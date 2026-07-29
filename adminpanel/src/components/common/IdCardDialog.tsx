/** IdCardDialog — preview, print or download one or many QR ID cards. */
import { Download, Printer } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { IdCard, type IdCardData } from "@/components/common/IdCard";
import { downloadCsv } from "@/utils/formatters";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  cards: IdCardData[];
}

export function IdCardDialog({ open, onOpenChange, title, cards }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-4xl overflow-y-auto">
        <DialogHeader className="no-print">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {cards.length} card{cards.length === 1 ? "" : "s"} ready — print or export the list.
          </DialogDescription>
        </DialogHeader>

        <div className="print-area flex flex-wrap justify-center gap-4 py-2">
          {cards.map((c) => (
            <IdCard key={c.id} person={c} />
          ))}
        </div>

        <DialogFooter className="no-print">
          <Button
            variant="outline"
            onClick={() =>
              downloadCsv(
                "id-cards.csv",
                cards.map((c) => ({ id: c.id, name: c.name, details: c.subtitle, meta: c.meta, role: c.role })),
              )
            }
          >
            <Download className="size-4" /> Export list (CSV)
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="size-4" /> Print cards
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
