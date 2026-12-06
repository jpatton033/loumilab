import { Component, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isModuleLoadError, recoverCurrentModuleLoad } from "@/lib/moduleRecovery";

export default class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    if (isModuleLoadError(error)) recoverCurrentModuleLoad();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <div className="max-w-md space-y-5 text-center" role="alert">
          <h1 className="font-hero text-3xl font-semibold">This page couldn’t load.</h1>
          <p className="text-muted-foreground">Check your connection, then try again.</p>
          <Button onClick={() => window.location.reload()}><RefreshCw aria-hidden="true" />Try again</Button>
        </div>
      </main>
    );
  }
}