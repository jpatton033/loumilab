import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { Image } from "https://deno.land/x/imagescript@1.3.0/mod.ts";
import { admin, requireUser } from "../_shared/auth.ts";
import { SITES_PLANS, mapLegacyPlan, type SitesPlanSlug } from "../_shared/sitesPlans.ts";

const bucket = "merchant-media";
const MAX = 5 * 1024 * 1024;
const Path = z.string().max(500).regex(/^[a-f0-9-]{36}\/[a-zA-Z0-9_./-]+$/).refine((p) => !p.includes(".."));
const Body = z.object({ action: z.enum(["list", "rename", "delete", "resolve"]), paths: z.array(Path).max(100).optional(), id: z.string().uuid().optional(), name: z.string().trim().min(1).max(160).optional(), folder: z.string().max(80).optional(), alt_text: z.string().max(500).optional(), search: z.string().max(160).default(""), filter: z.string().max(80).default(""), sort: z.enum(["newest", "name"]).default("newest"), page: z.number().int().min(0).max(10000).default(0), sync: z.boolean().default(false) });
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const delivery = (path: string) => `${Deno.env.get("SUPABASE_URL")}/functions/v1/sites-media?path=${encodeURIComponent(path)}`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    // Public delivery verifies a reference to a genuinely published site, never exposes a library listing.
    if (req.method === "GET") {
      const parsed = Path.safeParse(new URL(req.url).searchParams.get("path"));
      if (!parsed.success) return json({ error: "Image not found" }, 404);
      const path = parsed.data;
      const { data: isPublic, error } = await admin.rpc("sites_media_public", { _path: path });
      if (error || !isPublic) return json({ error: "Image not found" }, 404);
      const { data: asset } = await admin.from("merchant_media_assets").select("path,preview_path").eq("path", path).maybeSingle();
      if (!asset) return json({ error: "Image not found" }, 404);
      const { data, error: signError } = await admin.storage.from(bucket).createSignedUrl(asset.path, 300);
      if (signError || !data) return json({ error: "Image not found" }, 404);
      return new Response(null, { status: 302, headers: { ...corsHeaders, Location: data.signedUrl, "Cache-Control": "private, max-age=60" } });
    }
    const user = await requireUser(req);
    if (!user) return json({ error: "Sign in to manage your images." }, 401);
    const { data: merchant, error: merchantError } = await admin.from("merchants").select("id,plan_slug").eq("owner_id", user.id).maybeSingle();
    if (merchantError || !merchant) return json({ error: "Create your business first." }, 403);
    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization")! } }, auth: { persistSession: false } });

    if (req.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File) || file.size === 0 || file.size > MAX) return json({ error: "Choose an image no larger than 5 MB." }, 400);
      const meta = z.object({ name: z.string().trim().min(1).max(160), folder: z.string().max(80) }).safeParse({ name: form.get("name") || file.name, folder: form.get("folder") || "" });
      if (!meta.success) return json({ error: "Check the image name and folder." }, 400);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const png = bytes[0]===137 && bytes[1]===80 && bytes[2]===78 && bytes[3]===71;
      const jpeg = bytes[0]===255 && bytes[1]===216 && bytes[2]===255;
      if (!png && !jpeg) return json({ error: "Use a PNG, JPG or WebP image. SVG uploads are not supported." }, 400);
      // Check dimensions before allocating a decoder's pixel buffer (PNG IHDR/JPEG SOF).
      let w=0,h=0;
      if (png && bytes.length>=24) { const v=new DataView(bytes.buffer); w=v.getUint32(16); h=v.getUint32(20); }
      if (jpeg) { let i=2; while(i+9<bytes.length) { if(bytes[i++]!==255) break; const marker=bytes[i++]; const size=(bytes[i]<<8)|bytes[i+1]; if(size<2) break; if([192,193,194].includes(marker)){h=(bytes[i+3]<<8)|bytes[i+4];w=(bytes[i+5]<<8)|bytes[i+6];break;} i+=size; } }
      if(!w||!h||w*h>25_000_000||w>10000||h>10000) return json({error:"Use an image under 25 megapixels and 10,000 pixels per side."},400);
      let image: Image;
      try { image=await Image.decode(bytes); } catch { return json({ error: "That file could not be read as an image." }, 400); }
      if (image.width>2400 || image.height>2400) { const ratio=Math.min(2400/image.width,2400/image.height); image.resize(Math.max(1,Math.round(image.width*ratio)),Math.max(1,Math.round(image.height*ratio))); }
      const width=image.width,height=image.height;
      const encoded = png ? await image.encode() : await image.encodeJPEG(85);
      const path=`${merchant.id}/library/${crypto.randomUUID()}.${png?"png":"jpg"}`;
      const previewPath=path.replace(/\.(png|jpg)$/, "-preview.$1");
      const ratio=Math.min(1,600/image.width,600/image.height); image.resize(Math.max(1,Math.round(image.width*ratio)),Math.max(1,Math.round(image.height*ratio)));
      const preview=png ? await image.encode() : await image.encodeJPEG(80);
      const mime=png?"image/png":"image/jpeg";
      const {error:uploadError}=await client.storage.from(bucket).upload(path,encoded,{contentType:mime,upsert:false});
      if(uploadError) throw uploadError;
      const {error:previewError}=await client.storage.from(bucket).upload(previewPath,preview,{contentType:mime,upsert:false});
      if(previewError){await client.storage.from(bucket).remove([path]);throw previewError;}
      const {data:asset,error:insertError}=await admin.from("merchant_media_assets").insert({merchant_id:merchant.id,path,preview_path:previewPath,...meta.data,mime_type:mime,width,height,bytes:encoded.length+preview.length}).select().single();
      if(insertError){await client.storage.from(bucket).remove([path,previewPath]);throw insertError;}
      const {data:signed}=await client.storage.from(bucket).createSignedUrl(path,3600);
      return json({asset:{...asset,url:delivery(path),preview_url:signed?.signedUrl}});
    }
    const parsed=Body.safeParse(await req.json().catch(()=>null));
    if(!parsed.success) return json({error:parsed.error.flatten().fieldErrors},400);
    const body=parsed.data;
    if(body.action==="resolve") {
      const paths=(body.paths??[]).filter(p=>p.startsWith(`${merchant.id}/`));
      const {data:assets,error}=await client.from("merchant_media_assets").select("path").eq("merchant_id",merchant.id).eq("deleting",false).in("path",paths);if(error)throw error;
      const urls=await Promise.all((assets??[]).map(async a=>{const {data,error}=await client.storage.from(bucket).createSignedUrl(a.path,3600);if(error)throw error;return [delivery(a.path),data!.signedUrl];}));
      return json({urls:Object.fromEntries(urls)});
    }
    if(body.action==="list") {
      if(body.sync){
        // Discover legacy uploads with pagination; only known merchant image folders, never other accounts.
        for(const kind of ["logo","hero","item","library"]){
          let offset=0;
          for(;;){const {data:files,error}=await client.storage.from(bucket).list(`${merchant.id}/${kind}`,{limit:100,offset,sortBy:{column:"name",order:"asc"}});if(error)throw error;if(!files?.length)break;
            const rows=files.filter(f=>f.id && !f.name.includes("-preview.")).map(f=>({merchant_id:merchant.id,path:`${merchant.id}/${kind}/${f.name}`,name:f.name.slice(0,160),folder:kind==="library"?"":kind,mime_type:f.metadata?.mimetype??"image/jpeg",bytes:Number(f.metadata?.size??0)}));
            if(rows.length){const {error:e}=await admin.from("merchant_media_assets").upsert(rows,{onConflict:"path",ignoreDuplicates:true});if(e)throw e;}
            offset+=files.length;
          }
        }
      }
      let query=client.from("merchant_media_assets").select("*",{count:"exact"}).eq("merchant_id",merchant.id).eq("deleting",false);
      if(body.search) query=query.ilike("name",`%${body.search.replace(/[%_]/g,"")}%`);
      if(body.filter) query=query.eq("folder",body.filter);
      query=body.sort==="name"?query.order("name").order("id"):query.order("created_at",{ascending:false}).order("id");
      const {data:rows,count,error}=await query.range(body.page*24,body.page*24+23);if(error)throw error;
      const assets=await Promise.all((rows??[]).map(async a=>{const {data:signed,error}=await client.storage.from(bucket).createSignedUrl(a.preview_path??a.path,3600);if(error)throw error;return {...a,url:delivery(a.path),preview_url:signed?.signedUrl};}));
      const {data:usage,error:usageError}=await admin.rpc("sites_media_usage",{_merchant:merchant.id});if(usageError)throw usageError;
      const plan=merchant.plan_slug in SITES_PLANS ? merchant.plan_slug as SitesPlanSlug : mapLegacyPlan(merchant.plan_slug);
      return json({assets,count:count??0,usage,allowance:SITES_PLANS[plan].limits.mediaBytes});
    }
    if(!body.id) return json({error:"Choose an image."},400);
    const {data:asset,error:assetError}=await client.from("merchant_media_assets").select("*").eq("id",body.id).eq("merchant_id",merchant.id).maybeSingle();
    if(assetError||!asset)return json({error:"Image not found."},404);
    if(body.action==="rename"){
      const patch={...(body.name!==undefined?{name:body.name}:{}),...(body.folder!==undefined?{folder:body.folder}:{}),...(body.alt_text!==undefined?{alt_text:body.alt_text}:{})};
      const {error}=await client.from("merchant_media_assets").update(patch).eq("id",asset.id);if(error)throw error;return json({ok:true});
    }
    const {data:reservation,error:refsError}=await admin.rpc("sites_media_begin_delete",{_asset:asset.id,_merchant:merchant.id});if(refsError)throw refsError;
    const references=reservation?.references;
    if(references?.length)return json({error:`This image is used by: ${references.join(", ")}. Choose another image in the editor; its file is kept to protect your live site and versions.`,references},409);
    const {error:removeError}=await client.storage.from(bucket).remove([asset.path,...(asset.preview_path?[asset.preview_path]:[])]);if(removeError){await admin.from("merchant_media_assets").update({deleting:false}).eq("id",asset.id);throw removeError;}
    const {error:deleteError}=await client.from("merchant_media_assets").delete().eq("id",asset.id);if(deleteError)throw deleteError;
    return json({ok:true});
  } catch(error) { console.error("sites-media",error instanceof Error?error.message:"Operation failed");return json({error:"Could not finish the image operation. Please try again."},500); }
});