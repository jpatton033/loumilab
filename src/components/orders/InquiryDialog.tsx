import type { ComponentProps } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import InquiryForm from "@/components/orders/InquiryForm";

interface Props extends Omit<ComponentProps<typeof InquiryForm>, "bare" | "heading" | "intro"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
}

/** The inquiry form opened from an item's button, on the page the visitor is already on. */
const InquiryDialog = ({ open, onOpenChange, title, description, themeVars, ...form }: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent style={themeVars} className={`max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto sm:max-w-xl ${themeVars ? "border-[color:var(--site-muted)] text-[var(--site-text)]" : "bg-background"}`}>
      <DialogHeader>
        <DialogTitle style={themeVars ? { fontFamily: "var(--site-heading)" } : undefined}>{title}</DialogTitle>
        <DialogDescription className={themeVars ? "text-[var(--site-muted)]" : undefined}>{description}</DialogDescription>
      </DialogHeader>
      <InquiryForm key={form.item?.id ?? form.item?.name ?? "general"} {...form} themeVars={themeVars} bare />
    </DialogContent>
  </Dialog>
);

export default InquiryDialog;
