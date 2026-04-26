import * as React from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Customizations, Product } from "@/lib/cafe/types";

interface CustomizationModalProps {
  product: Product;
  isOpen: boolean;
  onClose: (customizations?: Customizations) => void;
}

export function CustomizationModal({ product, isOpen, onClose }: CustomizationModalProps) {
  const [customizations, setCustomizations] = React.useState<Customizations>({});

  // Guard against undefined product
  if (!product || !product.name) return null;

  const isBlackCoffee = product.name.toLowerCase().includes("black coffee");
  const isSandwich = product.category === "Sandwiches";

  const handleConfirm = () => {
    onClose(Object.keys(customizations).length > 0 ? customizations : undefined);
  };

  const handleCancel = () => {
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={handleCancel}>
      <div className="w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
        <Card className="p-6 bg-white">
              <h2 className="text-xl font-bold mb-4">Customize {product.name}</h2>

              {isBlackCoffee && (
                <div className="space-y-3 mb-6">
                  <h3 className="font-semibold text-amber-800">Coffee Options</h3>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={customizations.extraSugar || false}
                      onChange={(e) =>
                        setCustomizations((prev) => ({
                          ...prev,
                          extraSugar: e.target.checked,
                        }))
                      }
                      className="rounded"
                    />
                    <span>Extra Sugar</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={customizations.extraScent || false}
                      onChange={(e) =>
                        setCustomizations((prev) => ({
                          ...prev,
                          extraScent: e.target.checked,
                        }))
                      }
                      className="rounded"
                    />
                    <span>Extra Scent</span>
                  </label>
                </div>
              )}

              {isSandwich && (
                <div className="space-y-3 mb-6">
                  <h3 className="font-semibold text-amber-800">Condiments</h3>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={customizations.ketchup || false}
                      onChange={(e) =>
                        setCustomizations((prev) => ({
                          ...prev,
                          ketchup: e.target.checked,
                        }))
                      }
                      className="rounded"
                    />
                    <span>Ketchup</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={customizations.mayonnaise || false}
                      onChange={(e) =>
                        setCustomizations((prev) => ({
                          ...prev,
                          mayonnaise: e.target.checked,
                        }))
                      }
                      className="rounded"
                    />
                    <span>Mayonnaise</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={customizations.mustard || false}
                      onChange={(e) =>
                        setCustomizations((prev) => ({
                          ...prev,
                          mustard: e.target.checked,
                        }))
                      }
                      className="rounded"
                    />
                    <span>Mustard</span>
                  </label>
                </div>
              )}

              <div className="flex gap-3">
                <Button onClick={handleCancel} variant="outline" className="flex-1">
                  Skip
                </Button>
                <Button onClick={handleConfirm} className="flex-1">
                  Add to Cart
                </Button>
              </div>
            </Card>
          </div>
        </div>
  );
}