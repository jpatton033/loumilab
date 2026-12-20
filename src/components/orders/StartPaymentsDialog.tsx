import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { callConnect, useRefreshPayouts } from "@/lib/orders/connect";
import { START_PAYMENTS } from "@/lib/orders/paymentsMode";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where Stripe sends the merchant back to. */
  returnPath?: string;
}

/** Shown when a merchant switches on something that takes online payments without an eligible Stripe account. */
const StartPaymentsDialog = ({ open, onOpenChange, returnPath = "/sites/dashboard" }: Props) => {
  const [working, setWorking] = useState(false);
  const refresh = useRefreshPayouts();

  const connect = async () => {
    // Open the tab during the click so browsers don't block it.
    const tab = window.open("about:blank", "_blank");
    setWorking(true);
    const res = await callConnect("start", {}, returnPath);
    setWorking(false);
    if (res.url) {
      if (tab) tab.location.replace(res.url); else window.location.href = res.url;
      onOpenChange(false);
      void refresh();
      return;
    }
    tab?.close();
    toast.error("Couldn't open Stripe", { description: res.error ?? "Please try again in a moment." });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{START_PAYMENTS.title}</DialogTitle>
          <DialogDescription>{START_PAYMENTS.body}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{START_PAYMENTS.secondary}</Button>
          <Button onClick={connect} disabled={working}>
            {working ? <Loader2 size={14} className="animate-spin" /> : null} {START_PAYMENTS.primary}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default StartPaymentsDialog;
