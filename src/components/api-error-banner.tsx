import { AlertCircle, RefreshCw } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";

interface ApiErrorBannerProps {
  error: unknown;
  onRetry?: () => void;
  isRetrying?: boolean;
}

export function ApiErrorBanner({ error, onRetry, isRetrying }: ApiErrorBannerProps) {
  const isNotConfigured = error instanceof ApiError && error.code === "NOT_CONFIGURED";
  const message =
    error instanceof Error ? error.message : "An unexpected error occurred while loading data.";

  return (
    <Alert variant={isNotConfigured ? "default" : "destructive"} className="bg-muted/40">
      <AlertCircle className="h-4 w-4" />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <AlertTitle className="text-sm font-medium">
            {isNotConfigured ? "Backend not connected" : "Unable to load data"}
          </AlertTitle>
          <AlertDescription className="text-xs text-muted-foreground">
            {message}
          </AlertDescription>
        </div>
        {onRetry && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            disabled={isRetrying}
            className="shrink-0 self-start sm:self-center"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isRetrying ? "animate-spin" : ""}`} />
            Retry
          </Button>
        )}
      </div>
    </Alert>
  );
}