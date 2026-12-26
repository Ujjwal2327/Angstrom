// components/forms/ProfileForm/shared/DeleteDialog.js

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Trash } from "lucide-react";

export function DeleteDialog({ category, deleteHandler }) {
  return (
    <Dialog>
      <DialogTrigger
        type="button"
        className="text-muted-foreground hover:text-destructive transition-colors"
        aria-label={`remove ${category.toLowerCase()}`}
      >
        <Trash className="w-4 h-4" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove this {category.toLowerCase()}?</DialogTitle>
          <DialogDescription>
            It leaves the form now, and leaves your profile when you save.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-5">
          <DialogClose asChild>
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
            >
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            onClick={deleteHandler}
            variant="destructive"
            className="flex-1"
            aria-label={`remove ${category.toLowerCase()}`}
          >
            Remove
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
