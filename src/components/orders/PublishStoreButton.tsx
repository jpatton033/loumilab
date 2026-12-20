import { track, trackSitePublished, trackStoreCreated } from "@/lib/tracking";
import { useState } from "react";
import { Loader2, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { storePath, useSetStorefrontStatus, type SetupSnapshot } from "@/lib/orders/setup";
import { useAgreementStatus } from "@/lib/orders/agreements";
import { toast } from "sonner";

interface Props {
  snapshot: SetupSnapshot;
  catalogLabel?: string;
  size?: "sm" | "default";
  className?: string;
  onPublished?: () => void;
}

/**
 * The single publish/pause control. Whether it's on the dashboard or at the end
 * of the wizard, publishing means the same thing and explains itself first.
 */
const PublishStoreButton = ({ snapshot, catalogLabel = "items", size = "sm", className, onPublished }: Props) => {
  const setStatus = useSetStorefrontStatus();
  const { data: agreement } = useAgreementStatus();
  const [confirming, setConfirming] = useState(false);

  const agreementMissing = agreement?.signedIn === true && !agreement.accepted;
  const outstanding = snapshot.tasks.filter((t) => t.required && t.id !== "publish" && !t.done);
  const blocked = !snapshot.canPublish || !snapshot.storefrontId || agreementMissing;

  const apply = (status: "published" | "paused") => {
    if (!snapshot.storefrontId) return;
    setStatus.mutate(
      { id: snapshot.storefrontId, status },
      {
        onSuccess: () => {
          setConfirming(false);
          if (status === "published") {
            track("StorePublished");
            trackSitePublished({ method: "onboarding_publish" });
            trackStoreCreated({ method: "onboarding_publish" });
            toast.success("Your site is live", {
              description: "We've emailed your link. Share it whenever you like.",
            });
            onPublished?.();
          } else {
            toast.success("Store paused", {
              description: "Visitors can't see it right now. Resume any time — your link stays the same.",
            });
          }
        },
        onError: (error) =>
          toast.error("Couldn't update your store", {
            description: error instanceof Error ? error.message : "Please try again.",
          }),
      },
    );
  };

  if (snapshot.isPublic) {
    return (
      <Button
        size={size}
        variant="secondary"
        className={`rounded-full ${className ?? ""}`}
        disabled={setStatus.isPending}
        onClick={() => apply("paused")}
      >
        {setStatus.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
        Pause store
      </Button>
    );
  }

  return (
    <>
      <Button
        size={size}
        className={`rounded-full ${className ?? ""}`}
        disabled={blocked || setStatus.isPending}
        onClick={() => setConfirming(true)}
      >
        {setStatus.isPending ? <Loader2 size={14} className="animate-spin" /> : <Rocket size={14} />}
        {snapshot.status === "paused" ? "Resume store" : "Publish store"}
      </Button>

      {blocked && (outstanding.length > 0 || agreementMissing) && (
        <p className="w-full text-xs text-muted-foreground">
          Still to finish before publishing:{" "}
          {[
            ...outstanding.map((t) => (t.id === "catalog" ? catalogLabel : t.label)),
            ...(agreementMissing ? ["agree to the merchant terms and privacy policy"] : []),
          ].join(", ")}
          .
        </p>
      )}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish your store?</AlertDialogTitle>
            <AlertDialogDescription>
              Your site becomes publicly visible at{" "}
              <span className="font-semibold text-foreground">
                loumilab.com{snapshot.slug ? storePath(snapshot.slug) : ""}
              </span>
              . Online payments switch on once Stripe is connected; until then visitors can browse and contact you. You can pause it any time and your link never changes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not yet</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                apply("published");
              }}
            >
              {setStatus.isPending ? <Loader2 size={14} className="animate-spin" /> : null} Publish store
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default PublishStoreButton;
