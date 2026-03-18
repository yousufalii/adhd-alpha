import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Moon, Sun, Palette } from "lucide-react";

const THEMES = [
  { id: "default", name: "Light", icon: Sun, preview: "bg-gradient-to-br from-slate-50 via-indigo-50/30 to-slate-50" },
  { id: "dark", name: "Dark", icon: Moon, preview: "bg-slate-900" }
];

export default function ThemeCustomizer({ open, onOpenChange, currentTheme, onThemeChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette className="w-5 h-5" />
            Customize Your Dashboard
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-4">
          <div>
            <h4 className="text-sm font-medium mb-3">Theme</h4>
            <div className="grid grid-cols-2 gap-3">
              {THEMES.map(theme => {
                const Icon = theme.icon;
                return (
                  <button
                    key={theme.id}
                    onClick={() => onThemeChange(theme.id)}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      currentTheme === theme.id 
                        ? 'border-indigo-500 bg-indigo-50' 
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className={`w-full h-20 rounded-lg mb-3 ${theme.preview}`} />
                    <div className="flex items-center justify-center gap-2">
                      <Icon className="w-4 h-4" />
                      <span className="text-sm font-medium">{theme.name}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-xs text-slate-500 text-center">
            More customization options coming soon!
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}