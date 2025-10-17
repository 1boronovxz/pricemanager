"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ProjectsDrawer } from "@/components/projects-drawer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Plus, Copy, Trash2, Save, FolderOpen, FileJson, ChevronDown, ChevronRight } from "lucide-react";

// -----------------------------------------------------------------------------
// ПРАЙС (демо). Позже заменим импортом из CSV/БД
// -----------------------------------------------------------------------------
const PRICE = {
  МДФ: [
    { id: "mdf_paint", brand: "—", name: "Краска", unit: "кв.м", price: 30000 },
    { id: "mdf_veneer", brand: "—", name: "Шпон", unit: "кв.м", price: 35000 },
  ],
  ЛДСП: [
    { id: "ldsp_ru", brand: "Россия", name: "ЛДСП Россия", unit: "лист", price: 14000 },
    { id: "ldsp_egger1", brand: "Egger I", name: "ЛДСП Egger I", unit: "лист", price: 27000 },
    { id: "ldsp_egger2", brand: "Egger II", name: "ЛДСП Egger II", unit: "лист", price: 37000 },
    { id: "ldsp_krono", brand: "KronoSpan", name: "ЛДСП KronoSpan", unit: "лист", price: 18000 },
  ],
  ХДФ: [
    { id: "hdf_sheet", brand: "—", name: "ХДФ", unit: "лист", price: 5500 },
  ],
  КРОМКА: [
    { id: "edge_std", brand: "Стандарт", name: "Кромка стандарт", unit: "метр", price: 50 },
    { id: "edge_egger", brand: "Egger", name: "Кромка Egger", unit: "метр", price: 200 },
  ],
  СТОЛЕШНИЦА: [
    { id: "top_kedr", brand: "Кедр/Скиф", name: "Столешница Кедр/Скиф", unit: "лист", price: 30000 },
    { id: "top_egger1", brand: "Egger I СТ", name: "Столешница Egger I", unit: "лист", price: 56000 },
    { id: "top_egger2", brand: "Egger II СТ", name: "Столешница Egger II", unit: "лист", price: 95000 },
  ],
  ПЕТЛИ: [
    { id: "hinge_blum", brand: "Blum", name: "Петли Blum", unit: "шт", price: 1800 },
    { id: "hinge_hafele", brand: "Hafele", name: "Петли Hafele", unit: "шт", price: 650 },
    { id: "hinge_en7", brand: "EN7", name: "Петли EN7", unit: "шт", price: 200 },
  ],
  ЯЩИКИ: [
    { id: "box_tandem", brand: "Blum Tandem", name: "Ящики Blum Tandem", unit: "шт", price: 7500 },
    { id: "box_boyard", brand: "Boyard B‑Slide", name: "Ящики Boyard B‑Slide", unit: "шт", price: 4500 },
    { id: "box_tele", brand: "Телескоп", name: "Направляющие телескопические", unit: "шт", price: 2500 },
  ],
  ПРОЧЕЕ: [
    { id: "fasteners", brand: "—", name: "Крепёж", unit: "компл.", price: 1000 },
    { id: "hanger", brand: "—", name: "Навесы", unit: "компл.", price: 1000 },
    { id: "light", brand: "—", name: "Подсветка", unit: "компл.", price: 25000 },
    { id: "handles", brand: "—", name: "Ручки", unit: "шт", price: 1500 },
    { id: "gola", brand: "GOLA", name: "GOLA профиль", unit: "компл.", price: 15000 },
  ],
  УСЛУГИ: [
    { id: "srv_cut_ldsp", brand: "—", name: "Распил ЛДСП", unit: "лист", price: 2200 },
    { id: "srv_cut_hdf", brand: "—", name: "Распил ХДФ", unit: "лист", price: 1500 },
    { id: "srv_edge", brand: "—", name: "Закатка", unit: "метр", price: 210 },
    { id: "srv_drill", brand: "—", name: "Присадка", unit: "лист", price: 5000 },
    { id: "srv_pack", brand: "—", name: "Упаковка", unit: "лист", price: 1500 },
    { id: "srv_log", brand: "—", name: "Логистика", unit: "рейс", price: 8000 },
  ],
};

// -----------------------------------------------------------------------------
// Helpers & storage
// -----------------------------------------------------------------------------
const uid = () => Math.random().toString(36).slice(2, 10);
const TENGE = "₸";
const currency = (n: number | undefined) => (Number(n || 0)).toLocaleString("ru-RU", { maximumFractionDigits: 0 }) + ` ${TENGE}`;

const LS_PROJECTS = "nwpm_projects";
const LS_TEMPLATES = "nwpm_templates";
const load = (k: string, fallback: any) => { try { return JSON.parse(localStorage.getItem(k) || JSON.stringify(fallback)); } catch { return fallback; } };
const save = (k: string, v: any) => localStorage.setItem(k, JSON.stringify(v));

// Типы
export type Line = { id: string; category: string; priceRef?: string; name: string; unit: string; qty?: number; unitPrice?: number };
export type Item = { id: string; title: string; note?: string; lines: Line[]; services?: { logisticsQty: number }; collapsed?: boolean };
export type Project = { id: string; title: string; coefficient: number; createdAt: number; updatedAt: number; items: Item[]; costs: { overhead: number; agency: number }; assemblyPct: number };

const SERVICE_MAP: Record<string, any> = Object.fromEntries(PRICE["УСЛУГИ"].map((p) => [p.id, p]));
const getPriceById = (category: string, id?: string) => ((PRICE as any)[category] || []).find((p: any) => p.id === id);

// УСЛУГИ (авто)
function computeItemServices(item: Item) {
  const count = (cat: string) => item.lines.filter((l) => l.category === cat).reduce((s, l) => s + Number(l.qty || 0), 0);
  const ldspSheets = count("ЛДСП");
  const hdfSheets = count("ХДФ");
  const edgeMeters = count("КРОМКА");
  const logisticsQty = Math.max(item.services?.logisticsQty ?? 5, 5);
  const make = (id: string, qty: number) => { const p = SERVICE_MAP[id]; const total = qty * (p?.price || 0); return { id, name: p?.name, unit: p?.unit, unitPrice: p?.price || 0, qty, total }; };
  const rows = [ make("srv_cut_ldsp", ldspSheets), make("srv_cut_hdf", hdfSheets), make("srv_edge", edgeMeters), make("srv_drill", ldspSheets), make("srv_pack", ldspSheets), make("srv_log", logisticsQty) ];
  const sum = rows.reduce((s, r) => s + r.total, 0);
  return { rows, sum, ldspSheets, hdfSheets, edgeMeters, logisticsQty };
}

// Пересчёт
function recalc(project: Project) {
  const itemsTotals = project.items.map((it) => {
    const materials = it.lines.reduce((s, l) => s + Number(l.qty || 0) * Number(l.unitPrice || 0), 0);
    const svc = computeItemServices(it);
    const services = svc.sum;
    const withCoef = materials * project.coefficient;
    const baseNoOverhead = withCoef + services;
    return { id: it.id, materials, services, withCoef, baseNoOverhead };
  });

  const totals = itemsTotals.reduce((acc, t) => { acc.materials += t.materials; acc.services += t.services; acc.withCoef += t.materials * project.coefficient; acc.baseNoOverhead += t.baseNoOverhead; return acc; }, { materials: 0, services: 0, withCoef: 0, baseNoOverhead: 0 });

  const overhead = project.costs?.overhead || 0; const agency = project.costs?.agency || 0;
  const base = totals.withCoef + totals.services + overhead + agency;
  const rate = (project.assemblyPct ?? 15) / 100; // проценты → доля
  const grand = base / (1 - rate);
  const assembly = grand - base;
  const profit = totals.withCoef - totals.materials;
  const assemblyByItem = itemsTotals.map((t) => ({ id: t.id, share: totals.baseNoOverhead > 0 ? (t.baseNoOverhead / totals.baseNoOverhead) : 0 }));
  return { itemsTotals, totals, overhead, agency, assembly, grand, profit, rate, assemblyByItem };
}

// UI helpers
const CATEGORIES_FOR_LINES = Object.keys(PRICE).filter((k) => !["УСЛУГИ"].includes(k));
const tile = "rounded-xl bg-white/70 border border-gray-200 shadow-sm p-3";
const inputClass = "h-9 rounded-xl border border-gray-200 bg-gray-50 focus-visible:ring-2 focus-visible:ring-gray-300";

function LineRow({ line, onChange, onRemove }: { line: Line; onChange: (l: Line) => void; onRemove: () => void }) {
  const [cat, setCat] = useState(line.category || "ЛДСП");
  const list = (PRICE as any)[cat] || [];

  useEffect(() => { if (cat !== line.category) { onChange({ ...line, category: cat, priceRef: undefined, name: "", unit: "", unitPrice: 0, qty: undefined }); } }, [cat]);

  function applyPrice(id: string) { const found = list.find((p: any) => p.id === id); if (!found) return; onChange({ ...line, category: cat, priceRef: id, name: found.name, unit: found.unit, unitPrice: found.price }); }

  const lineTotal = Number(line.qty || 0) * Number(line.unitPrice || 0);
  const qtyValue = line.qty == null || line.qty === 0 ? "" : String(line.qty);
  const priceValue = line.unitPrice == null || line.unitPrice === 0 ? "" : String(line.unitPrice);

  return (
    <div className="space-y-2">
      {/* 1 колонка на мобилке, 12 на десктопе */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
        <div className="sm:col-span-3">
          <Label className="text-xs">Категория</Label>
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger className="h-9 w-full"><SelectValue /></SelectTrigger>
            <SelectContent>{CATEGORIES_FOR_LINES.map((k) => (<SelectItem key={k} value={k}>{k}</SelectItem>))}</SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-5">
          <Label className="text-xs">Тип</Label>
          <Select value={line.priceRef} onValueChange={applyPrice}>
            <SelectTrigger className="h-9 w-full"><SelectValue placeholder="Выбери из прайса" /></SelectTrigger>
            <SelectContent>{list.map((it: any) => (
  <SelectItem key={it.id} value={it.id}>
    <div className="flex items-center gap-3">
      <span className="h-6 w-6 rounded-md bg-indigo-500/10 text-indigo-600 flex items-center justify-center text-[10px] font-semibold">{(it.brand?.[0] || '•')}</span>
      <div className="leading-tight">
        <div className="text-sm">{it.name}</div>
        <div className="text-[11px] text-gray-500">{it.brand}</div>
      </div>
    </div>
  </SelectItem>
))}</SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label className="text-xs">Кол‑во</Label>
          <div className="relative">
            <Input
              className={`${inputClass} min-w-[96px] w-full sm:w-24 pr-10 text-right`}
              type="text"
              inputMode="decimal"
              pattern="[0-9.,]*"
              placeholder="0"
              value={qtyValue}
              onChange={(e) => onChange({
                ...line,
                qty: e.target.value === "" ? undefined : Number(String(e.target.value).replace(",", ".")),
              })}
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500">{line.unit || "—"}</span>
          </div>
        </div>
        <div className="sm:col-span-2">
          <Label className="text-xs">Цена</Label>
          <Input className={`${inputClass} w-full sm:w-28 text-right`} type="number" placeholder="0" value={priceValue} onChange={(e) => onChange({ ...line, unitPrice: e.target.value === "" ? undefined : Number(e.target.value) })} />
        </div>
        <div className="col-span-1 sm:col-span-12 flex justify-between items-center">
          <div className="text-sm text-gray-500">Сумма: <span className="font-medium text-gray-900">{currency(lineTotal)}</span></div>
          <Button variant="ghost" size="sm" onClick={onRemove}><Trash2 className="h-4 w-4" /></Button>
        </div>
      </div>
      <Separator />
    </div>
  );
}

function ServicesPanel({ item, onChange }: { item: Item; onChange: (it: Item) => void }) {
  const svc = useMemo(() => computeItemServices(item), [item]);
  return (
    <Card className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
      <CardHeader className="py-3">
        <CardTitle className="text-base sm:text-lg">Услуги (авто)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="overflow-hidden rounded-xl ring-1 ring-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Услуга</th>
                <th scope="col" className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Кол-во</th>
                <th scope="col" className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Цена</th>
                <th scope="col" className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Сумма</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {svc.rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2 text-sm text-gray-900 flex items-center gap-3">
                    <span className="h-8 w-8 flex items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600">
                      <svg viewBox="0 0 24 24" className="h-4 w-4"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 6a1 1 0 1 1 2 0v4h3a1 1 0 1 1 0 2H11a1 1 0 0 1-1-1V8Z"/></svg>
                    </span>
                    <div className="leading-tight">
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-gray-500">{r.unit}</div>
                    </div>
                  </td>
                  <td className="px-4 py-2 text-sm text-right">{r.qty}</td>
                  <td className="px-4 py-2 text-sm text-right">{currency(r.unitPrice)}</td>
                  <td className="px-4 py-2 text-sm text-right font-semibold">{currency(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Логистика (рейсы, мин. 5)</Label>
            <div className="relative">
              <Input className={`${inputClass} w-full pr-12`} type="number" min={5} value={item.services?.logisticsQty ?? 5} onChange={(e) => onChange({ ...item, services: { logisticsQty: Math.max(Number(e.target.value) || 5, 5) } })} />
              <span className="absolute right-3 bottom-2 text-xs text-gray-500">рейс</span>
            </div>
          </div>
          <div className="rounded-xl bg-white ring-1 ring-gray-200 p-3 flex items-center justify-between">
            <div className="text-sm text-gray-500">Итого услуги</div>
            <div className="text-lg font-semibold">{currency(svc.sum)}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}


function ItemSummary({ item, project, r, itemTotals }: { item: Item; project: Project; r: ReturnType<typeof recalc>; itemTotals: any }) {
  const svc = useMemo(() => computeItemServices(item), [item]);
  const materials = itemTotals.materials;
  const withCoef = materials * project.coefficient;
  const baseNoOverhead = withCoef + svc.sum;
  const itemShare = r.totals.baseNoOverhead > 0 ? baseNoOverhead / r.totals.baseNoOverhead : 0;
  const assemblyShare = r.assembly * itemShare;
  const itemTotal = baseNoOverhead + assemblyShare;

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardHeader className="py-3"><CardTitle className="text-base sm:text-lg">Расчёты по изделию</CardTitle></CardHeader>
      <CardContent className="space-y-2 text-sm">
        <RowKV k="Материалы" v={currency(materials)} />
        <RowKV k={`Материалы × ${project.coefficient}`} v={currency(withCoef)} />
        <RowKV k="Услуги (авто)" v={currency(svc.sum)} />
        <Separator />
        <RowKV k="База (без накладных)" v={currency(baseNoOverhead)} />
        <RowKV k={`Доля сборки (${Math.round((r.rate || 0.15) * 100)}%)`} v={currency(assemblyShare)} />
        <div className="flex justify-between text-base pt-2">
          <div className="font-medium">ИТОГО по изделию</div>
          <div className="font-bold">{currency(itemTotal)}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function RowKV({ k, v }: { k: React.ReactNode; v: React.ReactNode }) { return (<div className="flex justify-between"><div className="text-gray-500">{k}</div><div className="font-medium">{v}</div></div>); }

function ItemCard({ item, onChange, onClone, onRemove, onSaveTemplate, project, r, itemTotals }:
  { item: Item; onChange: (it: Item) => void; onClone: () => void; onRemove: () => void; onSaveTemplate: (tpl: any) => void; project: Project; r: ReturnType<typeof recalc>; itemTotals: any }) {

  const updateLine = (id: string, patch: Line) => onChange({ ...item, lines: item.lines.map((l) => (l.id === id ? patch : l)) });
  const addLine = () => onChange({ ...item, lines: [...item.lines, { id: uid(), category: "ЛДСП", name: "", unit: "", qty: undefined, unitPrice: undefined }] });

  // Подсчеты для хэдера и свёртки
  const svc = useMemo(() => computeItemServices(item), [item]);
  const materials = item.lines.reduce((s, l) => s + Number(l.qty || 0) * Number(l.unitPrice || 0), 0);
  const withCoef = materials * project.coefficient;
  const baseNoOverhead = withCoef + svc.sum;
  const itemShare = r.totals.baseNoOverhead > 0 ? baseNoOverhead / r.totals.baseNoOverhead : 0;
  const assemblyShare = r.assembly * itemShare;
  const itemTotal = baseNoOverhead + assemblyShare;

  const [collapsed, setCollapsed] = useState<boolean>(item.collapsed ?? false);

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3 w-full">
          <Button variant="ghost" size="sm" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Раскрыть" : "Свернуть"}>
            {collapsed ? <ChevronRight className="h-4 w-4"/> : <ChevronDown className="h-4 w-4"/>}
          </Button>
          <Input className="text-xl font-semibold h-10 flex-1" value={item.title} onChange={(e) => onChange({ ...item, title: e.target.value })} />
          <div className="ml-auto flex items-center gap-3">
            <div className="text-sm text-gray-600">Итого: <span className="font-semibold text-gray-900">{currency(itemTotal)}</span></div>
            <Button variant="outline" size="sm" onClick={onClone}><Copy className="h-4 w-4 mr-1"/>Клонировать</Button>
            <Dialog>
              <DialogTrigger asChild><Button variant="outline" size="sm">Сохранить как шаблон</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Сохранить шаблон изделия</DialogTitle></DialogHeader>
                <TemplateSaveForm item={item} onSave={onSaveTemplate} />
              </DialogContent>
            </Dialog>
            <Button variant="ghost" size="sm" onClick={onRemove}><Trash2 className="h-4 w-4"/></Button>
          </div>
        </div>
      </CardHeader>
      {!collapsed && (
        <CardContent className="pt-0">
  {/* Две колонки: слева гибкая, справа фикс 420px */}
  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
            <div>
              <div className="text-sm font-medium mb-2">Материалы и фурнитура</div>
              {item.lines.map((l) => (
                <LineRow key={l.id} line={l} onChange={(patch) => updateLine(l.id, patch)} onRemove={() => onChange({ ...item, lines: item.lines.filter((x) => x.id !== l.id) })} />
              ))}
              <div className="flex gap-2"><Button onClick={addLine} size="sm"><Plus className="h-4 w-4 mr-1"/>Добавить строку</Button></div>
            </div>
            <div className="space-y-4">
              <ServicesPanel item={item} onChange={onChange} />
              <ItemSummary item={item} project={project} r={r} itemTotals={{ materials }} />
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

function TemplateSaveForm({ item, onSave }: { item: Item; onSave: (tpl: any) => void }) {
  const [name, setName] = useState(item.title || "Шаблон изделия");
  return (
    <div className="space-y-3">
      <Label>Название шаблона</Label>
      <Input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
      <DialogFooter><Button onClick={() => onSave({ id: uid(), name, payload: item })}>Сохранить</Button></DialogFooter>
    </div>
  );
}

function HeaderTotals({ project, setProject, r }: { project: Project; setProject: (p: Project) => void; r: ReturnType<typeof recalc> }) {
  // строковый контрол для процента сборки — чтобы можно было очистить поле
  const [assemblyStr, setAssemblyStr] = useState<string>(String(project.assemblyPct ?? ""));
  useEffect(() => { setAssemblyStr(project.assemblyPct === undefined ? "" : String(project.assemblyPct)); }, [project.assemblyPct]);

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardContent className="py-3">
        <div className="grid grid-cols-12 gap-x-3 gap-y-2">
          <div className="col-span-12 md:col-span-6">
            <Label>Название проекта</Label>
            <Input className={inputClass} value={project.title} onChange={(e) => setProject({ ...project, title: e.target.value, updatedAt: Date.now() })} />
          </div>
          <div className="col-span-6 md:col-span-2">$1
            <Label>КЭФ (к материалам)</Label>
            <Input className={`${inputClass} w-full md:w-24 text-right`} type="number" step="0.01" value={project.coefficient} onChange={(e) => setProject({ ...project, coefficient: Number(e.target.value), updatedAt: Date.now() })} />
          </div>
          <div className="col-span-6 md:col-span-2">$1
            <Label>Сборка</Label>
            <div className="flex items-center gap-2">
              <Input
                className={`${inputClass} w-full md:w-20 text-right`}
                type="text"
                inputMode="decimal"
                pattern="[0-9.,]*"
                placeholder="15"
                value={assemblyStr}
                onChange={(e) => setAssemblyStr(e.target.value)}
                onBlur={() => {
                  const n = Number(String(assemblyStr).replace(",", "."));
                  setProject({ ...project, assemblyPct: Number.isFinite(n) ? n : 0, updatedAt: Date.now() });
                }}
              />
              <span className="text-sm text-gray-500">%</span>
            </div>
          </div>

          <div className="col-span-12 grid grid-cols-2 md:grid-cols-3 gap-2 text-sm mt-1">
            <Stat label="Материалы" value={currency(r.totals.materials)} />
            <Stat label={`Материалы×${project.coefficient}`} value={currency(r.totals.withCoef)} />
            <Stat label="Услуги (авто)" value={currency(r.totals.services)} />
            <Stat label="Накладные" value={currency(r.overhead)} />
            <Stat label="Агентские" value={currency(r.agency)} />
            <Stat label={`Сборка (${project.assemblyPct}%)`} value={currency(r.assembly)} />
          </div>

          <div className="col-span-12 text-2xl font-bold flex items-center gap-3 mt-1">
            ИТОГО: {currency(r.grand)}
            <Badge variant="outline">изделий: {project.items.length}</Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white shadow-sm ring-1 ring-gray-200 p-4 relative overflow-hidden">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600">
          {/* brand icon placeholder */}
          <svg viewBox="0 0 24 24" className="h-5 w-5"><path fill="currentColor" d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm1 10h3a1 1 0 1 1 0 2h-4a1 1 0 0 1-1-1V7a1 1 0 1 1 2 0v6Z"/></svg>
        </div>
        <div className="min-w-0">
          <div className="text-sm text-gray-500 truncate">{label}</div>
          <div className="text-xl font-semibold tracking-tight">{value}</div>
        </div>
      </div>
    </div>
  );
}


function TemplatesDrawer({ onInsertTemplate }: { onInsertTemplate: (t: any) => void }) {
  const [open, setOpen] = useState(false);
  const [templates, setTemplates] = useState(load(LS_TEMPLATES, []));
  const removeTemplate = (id: string) => { const next = templates.filter((t: any) => t.id !== id); save(LS_TEMPLATES, next); setTemplates(next); };
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild><Button variant="outline">Шаблоны</Button></SheetTrigger>
      <SheetContent className="w-[520px] sm:w-[620px] overflow-y-auto">
        <SheetHeader><SheetTitle>Шаблоны изделий</SheetTitle></SheetHeader>
        <div className="mt-3 space-y-3">
          {templates.length === 0 && <div className="text-sm text-gray-500">Шаблонов ещё нет. Сохрани карточку изделия как шаблон.</div>}
          {templates.map((t: any) => (
            <div key={t.id} className="rounded-xl border p-3">
              <div className="font-medium">{t.name}</div>
              <div className="text-xs text-gray-500">Строк: {t.payload?.lines?.length || 0}</div>
              <div className="mt-2 flex gap-2">
                <Button size="sm" onClick={() => onInsertTemplate(t)}>Вставить</Button>
                <Button size="sm" variant="ghost" onClick={() => removeTemplate(t.id)}><Trash2 className="h-4 w-4"/></Button>
              </div>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

async function exportToExcel(project: Project) {
  const XLSX = await import("xlsx");
  const rows: any[] = [];
  project.items.forEach((it, idx) => { it.lines.forEach((l) => { rows.push({ Изделие: `${idx + 1}. ${it.title}`, Категория: l.category, Тип: l.name, Ед: l.unit, Количество: Number(l.qty || 0), Цена: Number(l.unitPrice || 0), Сумма: Number(l.qty || 0) * Number(l.unitPrice || 0), }); }); });
  const wb = XLSX.utils.book_new();
  const wsDetail = XLSX.utils.json_to_sheet(rows); XLSX.utils.book_append_sheet(wb, wsDetail, "Детализация");
  const r = recalc(project);
  const summary = [ { Показатель: "Материалы", Значение: r.totals.materials }, { Показатель: `Материалы×${project.coefficient}`, Значение: r.totals.withCoef }, { Показатель: "Услуги (авто)", Значение: r.totals.services }, { Показатель: "Накладные", Значение: r.overhead }, { Показатель: "Агентские", Значение: r.agency }, { Показатель: `Сборка (${project.assemblyPct}%)`, Значение: r.assembly }, { Показатель: "ИТОГО", Значение: r.grand }, ];
  const wsSum = XLSX.utils.json_to_sheet(summary); XLSX.utils.book_append_sheet(wb, wsSum, "Сводка");
  XLSX.writeFile(wb, `${project.title || "project"}.xlsx`);
}

function makeLineFromPrice(category: string, id: string): Line { const p = getPriceById(category, id); return { id: uid(), category, priceRef: id, name: p?.name || "", unit: p?.unit || "", qty: undefined, unitPrice: p?.price }; }

function makeNewProject(): Project {
  return { id: uid(), title: "Новый расчёт", coefficient: 1.8, assemblyPct: 15, createdAt: Date.now(), updatedAt: Date.now(), items: [ { id: uid(), title: "Изделие №1", services: { logisticsQty: 5 }, collapsed: false, lines: [ makeLineFromPrice("ЛДСП", "ldsp_ru"), makeLineFromPrice("ХДФ", "hdf_sheet"), makeLineFromPrice("ПЕТЛИ", "hinge_blum"), ], }, ], costs: { overhead: 0, agency: 0 } };
}

export default function App() {
  const [project, setProject] = useState<Project>(makeNewProject());

  // авто‑сейв
  useEffect(() => {
    const list = load(LS_PROJECTS, []);
    const idx = list.findIndex((p: Project) => p.id === project.id);
    const copy = { ...project, updatedAt: Date.now() };
    if (idx >= 0) list[idx] = copy; else list.unshift(copy);
    save(LS_PROJECTS, list);
  }, [project]);

  const r = useMemo(() => recalc(project), [project]);

  const addItem = () => setProject({ ...project, items: [...project.items, { id: uid(), title: `Изделие №${project.items.length + 1}`, services: { logisticsQty: 5 }, collapsed: false, lines: [ makeLineFromPrice("ЛДСП", "ldsp_ru"), makeLineFromPrice("ХДФ", "hdf_sheet"), makeLineFromPrice("ПЕТЛИ", "hinge_blum"), ], }] });
  const updateItem = (id: string, patch: Item) => setProject({ ...project, items: project.items.map((it) => (it.id === id ? patch : it)) });
  const removeItem = (id: string) => setProject({ ...project, items: project.items.filter((it) => it.id !== id) });
  const cloneItem = (id: string) => { const src = project.items.find((i) => i.id === id); if (!src) return; const clone: Item = { ...src, id: uid(), title: src.title + " (копия)", lines: src.lines.map((l) => ({ ...l, id: uid() })), }; setProject({ ...project, items: [...project.items, clone] }); };
  const insertTemplate = (t: any) => { const payload = t.payload; const clone: Item = { id: uid(), title: payload.title || t.name, lines: (payload.lines || []).map((l: Line) => ({ ...l, id: uid() })), services: { logisticsQty: 5 }, collapsed: false }; setProject({ ...project, items: [...project.items, clone] }); };
  const saveTemplateFromItem = (item: Item) => { const list = load(LS_TEMPLATES, []); const entry = { id: uid(), name: item.title, payload: item }; list.unshift(entry); save(LS_TEMPLATES, list); }

  return (
    <div className="p-6 max-w-[1200px] mx-auto space-y-4">
      <div className="flex gap-2 flex-wrap">
        <ProjectsDrawer project={project} setProject={setProject} />
        <TemplatesDrawer onInsertTemplate={insertTemplate} />
        <Button onClick={addItem}><Plus className="h-4 w-4 mr-1"/>Добавить изделие</Button>
        <Button variant="secondary" onClick={() => exportToExcel(project)}><Download className="h-4 w-4 mr-1"/>Экспорт Excel</Button>
      </div>

      <HeaderTotals project={project} setProject={setProject} r={r} />

      <Tabs defaultValue="items" className="w-full">
        <TabsList>
          <TabsTrigger value="items">Изделия</TabsTrigger>
          <TabsTrigger value="costs">Накладные</TabsTrigger>
        </TabsList>
        <TabsContent value="items" className="space-y-4 mt-4">
          {project.items.map((it) => {
            const itr = r.itemsTotals.find((x: any) => x.id === it.id) || { materials: 0 };
            return (
              <ItemCard key={it.id} item={it} project={project} r={r} itemTotals={itr} onChange={(patch) => updateItem(it.id, patch)} onClone={() => cloneItem(it.id)} onRemove={() => removeItem(it.id)} onSaveTemplate={(tpl) => saveTemplateFromItem(tpl.payload)} />
            );
          })}
        </TabsContent>
        <TabsContent value="costs" className="mt-4">
          <Card className="rounded-2xl shadow-sm">
            <CardContent className="py-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Накладные</Label>
                <Input className={inputClass} type="number" value={project.costs.overhead} onChange={(e) => setProject({ ...project, costs: { ...project.costs, overhead: Number(e.target.value) } })} />
              </div>
              <div>
                <Label>Агентские</Label>
                <Input className={inputClass} type="number" value={project.costs.agency} onChange={(e) => setProject({ ...project, costs: { ...project.costs, agency: Number(e.target.value) } })} />
              </div>
              <div className="col-span-1 sm:col-span-2 text-sm text-gray-500">Сборка считается как доля от ИТОГО проекта и распределяется по изделиям пропорционально базе (материалы×КЭФ + услуги).</div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
