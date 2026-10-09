import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { apiDelete, apiPatch, apiPost, apiUpload } from "@/lib/api";
import { errorDetail } from "@/lib/errors";
import { compressImage } from "@/lib/image";
import type { Category, ImageUpload, Product } from "@/lib/types";

interface SizeRow {
  id: string;
  name: string;
  price: number;
}

interface ProductFormDialogProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  product?: Product | null;
  defaultCategoryId?: string;
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);
}

export function ProductFormDialog({ open, onClose, categories, product, defaultCategoryId }: ProductFormDialogProps) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sizes, setSizes] = useState<SizeRow[]>([]);
  const [image, setImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleteArmed, setDeleteArmed] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCategoryId(product?.category_id ?? defaultCategoryId ?? categories[0]?.id ?? "");
    setName(product?.name ?? "");
    setDescription(product?.description ?? "");
    setSizes(
      product
        ? product.sizes.map((s) => ({ id: s.id, name: s.name, price: s.price }))
        : [{ id: newId(), name: "Único", price: 0 }],
    );
    setImage(product?.image ?? null);
    setUploading(false);
    setDeleteArmed(false);
  }, [open, product, defaultCategoryId, categories]);

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["admin-menu"] });
    void qc.invalidateQueries({ queryKey: ["menu"] });
  };

  const save = useMutation({
    mutationFn: () => {
      const payloadSizes = sizes.map((s) => ({
        id: s.id,
        name: s.name.trim() || "Único",
        price: Number(s.price) || 0,
      }));
      if (product) {
        return apiPatch<Product>(`/admin/products/${product.id}`, {
          name: name.trim(),
          description: description.trim(),
          image,
          sizes: payloadSizes,
        });
      }
      return apiPost<Product>("/admin/products", {
        category_id: categoryId,
        name: name.trim(),
        description: description.trim(),
        image,
        sizes: payloadSizes.map(({ name: n, price }) => ({ name: n, price })),
      });
    },
    onSuccess: (updated) => {
      toast.success(product ? "Produto atualizado" : `${updated.name} criado no cardápio`);
      invalidate();
      onClose();
    },
    onError: (err) => toast.error(errorDetail(err)),
  });

  const remove = useMutation({
    mutationFn: () => apiDelete<void>(`/admin/products/${product?.id}`),
    onSuccess: () => {
      toast.success("Produto excluído do cardápio");
      invalidate();
      onClose();
    },
    onError: (err) => toast.error(errorDetail(err)),
  });

  const handlePick = async (file: File | undefined) => {
    if (!file) return;
    try {
      setUploading(true);
      const compressed = await compressImage(file);
      const form = new FormData();
      form.append("file", compressed);
      const res = await apiUpload<ImageUpload>("/images", form);
      setImage(res.url);
      toast.success("Foto enviada");
    } catch (err) {
      toast.error(errorDetail(err, "Não foi possível enviar a foto"));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleSave = () => {
    if (name.trim().length < 2) return toast.error("Informe o nome do produto");
    if (sizes.length === 0) return toast.error("Adicione ao menos um tamanho");
    if (sizes.some((s) => Number(s.price) <= 0)) return toast.error("Informe preços maiores que zero");
    save.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto rounded-2xl sm:max-w-md" data-testid="product-form-dialog">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-extrabold text-[#2A1810]" data-testid="product-form-title">
            {product ? "Editar produto" : "Novo produto"}
          </DialogTitle>
          <DialogDescription>
            {product ? "Ajuste nome, foto, tamanhos e preços." : "Cadastre um item novo no cardápio da casa."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {!product && (
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <div className="flex flex-wrap gap-1.5" data-testid="product-form-categories">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    data-testid={`product-form-category-${c.id}`}
                    onClick={() => setCategoryId(c.id)}
                    className={
                      categoryId === c.id
                        ? "min-h-[44px] rounded-full border-2 border-[#D9381E] bg-[#FEF3C7] px-3 text-sm font-bold text-[#2A1810]"
                        : "min-h-[44px] rounded-full border border-[#E8DDD5] bg-card px-3 text-sm font-semibold text-[#7C5D4F]"
                    }
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="pf-name">Nome</Label>
            <Input
              id="pf-name"
              data-testid="product-form-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Pastel de Queijo"
              className="h-11 border-[#E8DDD5]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pf-desc">Descrição</Label>
            <Textarea
              id="pf-desc"
              data-testid="product-form-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="O que vem no recheio..."
              className="min-h-[64px] border-[#E8DDD5] bg-card"
              maxLength={300}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Foto</Label>
            <div className="flex items-center gap-3">
              {image ? (
                <>
                  <img src={image} alt="Foto do produto" className="h-20 w-20 rounded-xl border border-[#E8DDD5] object-cover" data-testid="product-form-photo-preview" />
                  <div className="flex flex-col gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      data-testid="product-form-photo-replace"
                      disabled={uploading}
                      onClick={() => fileRef.current?.click()}
                      className="h-11 rounded-full"
                    >
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                      Trocar foto
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      data-testid="product-form-photo-remove"
                      onClick={() => setImage(null)}
                      className="h-11 rounded-full text-red-700 hover:bg-red-50"
                    >
                      <X className="h-4 w-4" /> Remover
                    </Button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  data-testid="product-form-photo-add"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#E8DDD5] text-xs font-semibold text-[#7C5D4F] transition-colors hover:border-[#D9381E] hover:text-[#D9381E]"
                >
                  {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
                  {uploading ? "Enviando..." : "Adicionar foto"}
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                data-testid="product-photo-input"
                className="hidden"
                onChange={(e) => void handlePick(e.target.files?.[0])}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Tamanhos e preços</Label>
            <div className="space-y-2">
              {sizes.map((s, idx) => (
                <div key={s.id} className="flex items-center gap-2">
                  <Input
                    data-testid={`product-form-size-name-${idx}`}
                    value={s.name}
                    onChange={(e) =>
                      setSizes((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                    }
                    placeholder="Tamanho (ex: Média)"
                    className="h-11 flex-1 border-[#E8DDD5]"
                  />
                  <Input
                    data-testid={`product-form-size-price-${idx}`}
                    type="number"
                    step={0.5}
                    min={0}
                    value={s.price}
                    onChange={(e) =>
                      setSizes((prev) => prev.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) } : x)))
                    }
                    className="h-11 w-24 border-[#E8DDD5] text-right"
                    aria-label="Preço"
                  />
                  <button
                    type="button"
                    data-testid={`product-form-size-remove-${idx}`}
                    disabled={sizes.length <= 1}
                    onClick={() => setSizes((prev) => prev.filter((_, i) => i !== idx))}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#7C5D4F] transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-30"
                    aria-label="Remover tamanho"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="product-form-size-add"
              disabled={sizes.length >= 6}
              onClick={() => setSizes((prev) => [...prev, { id: newId(), name: "", price: 0 }])}
              className="h-11 rounded-full"
            >
              <Plus className="h-4 w-4" /> Adicionar tamanho
            </Button>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          {product && (
            <Button
              type="button"
              variant="ghost"
              data-testid="product-form-delete"
              disabled={remove.isPending}
              onClick={() => (deleteArmed ? remove.mutate() : setDeleteArmed(true))}
              className="h-11 rounded-full text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
              {deleteArmed ? "Confirmar exclusão?" : "Excluir"}
            </Button>
          )}
          <Button
            type="button"
            data-testid="product-form-save"
            disabled={save.isPending || uploading}
            onClick={handleSave}
            className="h-11 flex-1 rounded-full bg-[#D9381E] font-bold text-white sm:flex-none sm:px-6"
          >
            {save.isPending ? "Salvando..." : "Salvar produto"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
