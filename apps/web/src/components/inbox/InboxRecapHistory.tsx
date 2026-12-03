import type { SavedInboxRecap, StatsGetRecapResult } from "@synara/contracts";
import { useState, type ReactNode } from "react";
import { Button } from "~/components/ui/button";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "~/components/ui/collapsible";
import { deleteSavedRecap, readSavedRecaps, saveRecap } from "./localSavedRecaps";

type HistoryProps = {
  recap: StatsGetRecapResult | undefined;
  renderRecap: (saved: SavedInboxRecap) => ReactNode;
};

export function InboxRecapHistory({ recap, renderRecap }: HistoryProps) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<SavedInboxRecap[]>(readSavedRecaps);
  const [justSaved, setJustSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runUpdate = (update: () => SavedInboxRecap[], isSave: boolean) => {
    try {
      setSaved(update());
      setErrorMessage(null);
      setJustSaved(isSave);
      if (isSave) setOpen(true);
    } catch (error) {
      setJustSaved(false);
      setErrorMessage(
        error instanceof Error ? error.message : "The saved recap could not be updated.",
      );
    }
  };

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CollapsibleTrigger className="text-ui font-medium">
          Saved recaps {open ? "−" : "+"}
        </CollapsibleTrigger>
        <Button
          variant="outline"
          size="sm"
          disabled={!recap}
          onClick={() => recap && runUpdate(() => saveRecap(recap), true)}
        >
          Save recap
        </Button>
      </div>
      <p className="text-ui-sm text-muted-foreground">
        Saved recaps stay on this computer. Saving a day again updates that day.
      </p>
      {justSaved ? (
        <p role="status" className="text-ui-sm text-status-success">
          Recap saved on this computer.
        </p>
      ) : null}
      {errorMessage ? (
        <p role="alert" className="text-ui-sm text-destructive">
          {errorMessage}
        </p>
      ) : null}
      <CollapsiblePanel className="flex flex-col gap-3">
        {saved.length === 0 ? (
          <p className="text-ui-sm text-muted-foreground">No saved recaps yet.</p>
        ) : null}
        {saved.map((item) => (
          <Collapsible key={item.id} className="rounded-2xl border border-border p-4">
            <div className="flex items-center justify-between gap-3">
              <CollapsibleTrigger className="min-w-0 text-left text-ui">
                {item.day} · {item.sourceHostName}
                <span className="block text-ui-xs text-muted-foreground">
                  {item.timezone} · saved {new Date(item.savedAt).toLocaleString()}
                </span>
              </CollapsibleTrigger>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => runUpdate(() => deleteSavedRecap(item.id), false)}
              >
                Delete
              </Button>
            </div>
            <CollapsiblePanel className="pt-4">{renderRecap(item)}</CollapsiblePanel>
          </Collapsible>
        ))}
      </CollapsiblePanel>
    </Collapsible>
  );
}
