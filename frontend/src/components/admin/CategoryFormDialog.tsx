import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiDelete, apiPatch, apiPost } from "@/lib/api";
import { errorDetail } from "@/lib/errors";
import type { Category } from "@/lib/types";

interface CategoryFormDialogProps {
  open: boolean;
  onClose: () => void;
  category?: Category | null; // null → create mode
}

export function CategoryFormDialog({ open, onClose, category }: CategoryFormDialogProps) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [addonPrice, setAddonPrice] = useState("0");
  const [deleteArmed, setDeleteArmed] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(category?.name ?? "");
    setAddonPrice(String(category?.addon_price ?? 0));
    setDeleteArmed(false);
  }, [open, category]);

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["admin-menu"] });
    void qc.invalidateQueries({ queryKey: ["menu"] });
  };

  const save = useMutation({
    mutationFn: () => {
      const payload = { name: name.trim(), addon_price: Number(addonPrice) || 0 };
      return category
        ? apiPatch<Category>(`/admin/categories/${category.id}`, payload)
        : apiPost<Category>("/admin/categories", payload);
    },
    onSuccess: (cat) => {
      toast.success(category ? "Categoria atualizada" : `Categoria "${cat.name}" criada`);
      invalidate();
      onClose();
    },
    onError: (err) => toast.error(errorDetail(err)),
  });

  const remove = useMutation({
    mutationFn: () => apiDelete<void>(`/admin/categories/${category?.id}`),
    onSuccess: () => {
      toast.success("Categoria removida");
      invalidate();
      onClose();
    },
    onError: (err) => toast.error(errorDetail(err)),
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-2xl sm:max-w-sm" data-testid="category-form-dialog">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-extrabold text-[#2A1810]" data-testid="category-form-title">
            {category ? "Editar categoria" : "Nova categoria"}
          </DialogTitle>
          <DialogDescription>
            O preço do adicional vale para todo item da categoria (regra do cardápio).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="cf-name">Nome</Label>
            <Input
              id="cf-name"
              data-testid="category-form-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Esfihas"
              className="h-11 border-[#E8DDD5]"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cf-addon">Preço do adicional (R$)</Label>
            <Input
              id="cf-addon"
              data-testid="category-form-addon-price"
              type="number"
              step={0.5}
              min={0}
              value={addonPrice}
              onChange={(e) => setAddonPrice(e.target.value)}
              className="h-11 border-[#E8DDD5] text-right"
            />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          {category && (
            <Button
              type="button"
              variant="ghost"
              data-testid="category-form-delete"
              disabled={remove.isPending}
              onClick={() => (deleteArmed ? remove.mutate() : setDeleteArmed(true))}
              className="h-11 rounded-full text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
              {deleteArmed ? "Confirmar?" : "Excluir"}
            </Button>
          )}
          <Button
            type="button"
            data-testid="category-form-save"
            disabled={save.isPending || name.trim().length < 2}
            onClick={() => save.mutate()}
            className="h-11 flex-1 rounded-full bg-[#D9381E] font-bold text-white sm:flex-none sm:px-6"
          >
            {save.isPending ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
