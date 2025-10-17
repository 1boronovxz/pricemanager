"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, FolderOpen, Plus, Trash2, Download, FileJson } from "lucide-react";

// Подстрой под твои типы, если у тебя Project отличается.
export type Project = {
  id: string;
  title: string;
  updatedAt: number;
  createdAt: number;
  // ...дальше любые поля проекта
};

const LS_KEY = "pricemanager.projects.v1";

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as Project[]) : [];
  } catch {
    return [];
  }
}

function saveProjects(list: Project[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(list));
}

export function ProjectsDrawer({
  project,
  setProject,
}: {
  project: Project;
  setProject: (p: Project) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [list, setList] = React.useState<Project[]>([]);

  React.useEffect(() => {
    setList(loadProjects());
  }, []);

  function saveCurrent() {
    const items = loadProjects();
    const copy = { ...project, updatedAt: Date.now() };
    const idx = items.findIndex((p) => p.id === project.id);
    if (idx >= 0) items[idx] = copy;
    else items.unshift(copy);
    saveProjects(items);
    setList(items);
  }

  function createNew() {
    const p: Project = {
      id: uid(),
      title: "Новый расчёт",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } as Project;
    setProject(p);
  }

  function openProject(p: Project) {
    setProject(p);
    setOpen(false);
  }

  function duplicate(p: Project) {
    const dup: Project = {
      ...p,
      id: uid(),
      title: p.title + " (копия)",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const items = [dup, ...list];
    saveProjects(items);
    setList(items);
  }

  function removeOne(id: string) {
    const items = list.filter((p) => p.id !== id);
    saveProjects(items);
    setList(items);
  }

  function exportJSON(p: Project) {
    const blob = new Blob([JSON.stringify(p, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${p.title || "project"}.json`;
    a.click();
  }

  function importJSON(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const p: Project = {
          ...parsed,
          id: parsed.id || uid(),
          updatedAt: Date.now(),
          createdAt: parsed.createdAt || Date.now(),
        };
        const items = [p, ...loadProjects()];
        saveProjects(items);
        setList(items);
        setProject(p);
        setOpen(false);
      } catch {
        alert("Ошибка импорта JSON");
      }
    };
    reader.readAsText(file);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" className="whitespace-nowrap">
          <FolderOpen className="h-4 w-4 mr-1" />
          Проекты
        </Button>
      </SheetTrigger>

      <SheetContent className="w-[520px] sm:w-[620px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Мои проекты</SheetTitle>
        </SheetHeader>

        <div className="py-3 flex flex-wrap gap-2">
          <Button onClick={saveCurrent}>
            <Save className="h-4 w-4 mr-1" />
            Сохранить текущий
          </Button>
          <Button variant="secondary" onClick={createNew}>
            <Plus className="h-4 w-4 mr-1" />
            Новый
          </Button>
          <label className="ml-auto text-sm inline-flex items-center gap-2 cursor-pointer">
            <FileJson className="h-4 w-4" />
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => e.target.files && importJSON(e.target.files[0])}
            />
            Импорт JSON
          </label>
        </div>

        <Separator />

        <div className="mt-3 space-y-3">
          {list.length === 0 && (
            <div className="text-sm text-gray-500">Пока пусто. Сохрани текущий проект.</div>
          )}
          {list.map((p) => (
            <div key={p.id} className="rounded-xl ring-1 ring-gray-200 p-3 bg-white">
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <Label className="text-xs text-gray-500">Название</Label>
                  <Input
                    value={p.title}
                    onChange={(e) => {
                      const next = list.map((x) => (x.id === p.id ? { ...x, title: e.target.value } : x));
                      setList(next);
                      saveProjects(next);
                    }}
                    className="mt-1"
                  />
                  <div className="mt-1 text-[11px] text-gray-500">
                    Обновлён: {new Date(p.updatedAt).toLocaleString()}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Button size="sm" onClick={() => openProject(p)}>
                    Открыть
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => duplicate(p)}>
                    Дублировать
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => exportJSON(p)}>
                    <Download className="h-4 w-4 mr-1" />
                    JSON
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => removeOne(p.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
