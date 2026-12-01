import React, { useState } from 'react';
import {
  CopyPlus,
  BookmarkPlus,
  Check,
  Pencil,
  Trash2,
  Sparkles,
  Layers,
  Save,
  X,
  ImagePlus
} from 'lucide-react';
import { ProductTemplate, StoreSection } from '../types';
import { useStore } from '../store/useStore';

interface AdminProductTemplatesPanelProps {
  templates: ProductTemplate[];
  sections: StoreSection[];
  selectedTemplateId: string | null;
  onApplyTemplate: (template: ProductTemplate) => void;
  onSaveAsNewTemplate: (templateName: string) => Promise<void>;
  onUpdateSelectedTemplate: (template: ProductTemplate) => Promise<void>;
  onClearSelection: () => void;
  onFocusImageUpload?: () => void;
}

export const AdminProductTemplatesPanel: React.FC<AdminProductTemplatesPanelProps> = ({
  templates,
  sections,
  selectedTemplateId,
  onApplyTemplate,
  onSaveAsNewTemplate,
  onUpdateSelectedTemplate,
  onClearSelection,
  onFocusImageUpload
}) => {
  const { deleteProductTemplate, updateProductTemplate, openDeleteModal, addToast } = useStore();

  const [showCreateTemplateBox, setShowCreateTemplateBox] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [isSavingTpl, setIsSavingTpl] = useState(false);

  const [renamingTemplateId, setRenamingTemplateId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId) || null;

  const handleSaveNew = async () => {
    const cleanName = newTemplateName.trim();
    if (!cleanName) {
      addToast({
        type: 'error',
        title: 'اكتب اسم القالب أولاً',
        description: 'مثال: قالب هودي أوفر سايز 890'
      });
      return;
    }
    setIsSavingTpl(true);
    try {
      await onSaveAsNewTemplate(cleanName);
      setNewTemplateName('');
      setShowCreateTemplateBox(false);
    } finally {
      setIsSavingTpl(false);
    }
  };

  const handleUpdateCurrentTemplate = async () => {
    if (!selectedTemplate) return;
    setIsSavingTpl(true);
    try {
      await onUpdateSelectedTemplate(selectedTemplate);
    } finally {
      setIsSavingTpl(false);
    }
  };

  const handleSaveRename = async (tplId: string) => {
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    await updateProductTemplate(tplId, { templateName: trimmed });
    setRenamingTemplateId(null);
    setRenameValue('');
  };

  const handleDeleteTemplate = (tpl: ProductTemplate) => {
    openDeleteModal({
      title: 'حذف قالب الهودي',
      description: 'سيتم حذف هذا القالب فقط ولن تتأثر المنتجات المنشورة مسبقاً منه.',
      itemLabel: tpl.templateName,
      onConfirm: async () => {
        await deleteProductTemplate(tpl.id);
        if (selectedTemplateId === tpl.id) {
          onClearSelection();
        }
      }
    });
  };

  return (
    <div
      id="admin-product-templates-panel"
      className="bg-stone-950/80 border border-amber-500/30 rounded-2xl p-4 space-y-3.5"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
            <CopyPlus className="w-4 h-4" />
          </div>
          <div>
            <h5 className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
              <span>قوالب الهوديز الجاهزة ({templates.length})</span>
              {selectedTemplate && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
                  مطبق: {selectedTemplate.templateName}
                </span>
              )}
            </h5>
            <p className="text-[11px] text-stone-400 mt-0.5">
              احفظ مواصفات الهودي (الوصف، السعر، الخامة، الألوان) كقالب دائم، ثم طبّقه وغيّر الصورة فقط لنشر منتجات جديدة بسرعة.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {selectedTemplate && (
            <button
              id="update-selected-template-btn"
              type="button"
              disabled={isSavingTpl}
              onClick={handleUpdateCurrentTemplate}
              className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ تعديلات القالب</span>
            </button>
          )}
          <button
            id="toggle-save-new-template-btn"
            type="button"
            onClick={() => setShowCreateTemplateBox((prev) => !prev)}
            className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[11px] font-bold flex items-center gap-1.5 transition-colors"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>{showCreateTemplateBox ? 'إلغاء' : 'حفظ النموذج الحالي كقالب'}</span>
          </button>
        </div>
      </div>

      {/* Inline Save As New Template Form */}
      {showCreateTemplateBox && (
        <div className="p-3 rounded-xl bg-stone-900 border border-amber-500/40 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 animate-in fade-in">
          <input
            id="new-template-name-input"
            type="text"
            placeholder="اسم القالب (مثال: قالب أوفر سايز 890 - طبعات خاصة)"
            value={newTemplateName}
            onChange={(e) => setNewTemplateName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveNew();
              }
            }}
            className="flex-1 bg-stone-950 border border-stone-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-stone-100 placeholder-stone-500 focus:outline-none"
          />
          <button
            id="confirm-save-new-template-btn"
            type="button"
            disabled={isSavingTpl}
            onClick={handleSaveNew}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors shrink-0"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isSavingTpl ? 'جاري الحفظ...' : 'حفظ القالب بشكل دائم'}</span>
          </button>
        </div>
      )}

      {/* Selected Template Quick Banner */}
      {selectedTemplate && (
        <div className="p-2.5 rounded-xl bg-emerald-950/25 border border-emerald-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 text-emerald-300">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              تم تعبئة البيانات من قالب <strong>«{selectedTemplate.templateName}»</strong>. القالب سيظل محفوظاً — ارفع صورة المنتج الجديد واضغط «نشر الهودي».
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onFocusImageUpload && (
              <button
                type="button"
                onClick={onFocusImageUpload}
                className="px-2.5 py-1 rounded-lg bg-amber-500 text-black font-bold flex items-center gap-1 hover:bg-amber-400 transition-colors"
              >
                <ImagePlus className="w-3 h-3" />
                <span>اختر الصور الآن</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClearSelection}
              className="px-2 py-1 rounded-lg bg-stone-900 border border-stone-700 text-stone-300 hover:text-white transition-colors"
            >
              فك التحديد
            </button>
          </div>
        </div>
      )}

      {/* Saved Templates List */}
      {templates.length === 0 ? (
        <div className="p-3.5 rounded-xl bg-stone-900/50 border border-dashed border-stone-800 text-center text-[11px] text-stone-400">
          لا توجد قوالب محفوظة بعد. املأ بيانات الهودي مرة واحدة (السعر، الوصف، الألوان) ثم اضغط &quot;حفظ النموذج الحالي كقالب&quot; لإعادة استخدامه لاحقاً وتغيير الصورة فقط.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {templates.map((tpl) => {
            const isSelected = selectedTemplateId === tpl.id;
            const sec = sections.find((s) => s.id === tpl.sectionId);
            const isRenaming = renamingTemplateId === tpl.id;

            return (
              <div
                key={tpl.id}
                id={`template-card-${tpl.id}`}
                className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? 'bg-amber-500/10 border-amber-500/60 shadow-md shadow-amber-950/30'
                    : 'bg-stone-900/80 border-stone-800 hover:border-stone-700'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    {isRenaming ? (
                      <div className="flex items-center gap-1 flex-1">
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          className="flex-1 bg-stone-950 border border-amber-500 rounded-lg px-2 py-1 text-xs text-stone-100 focus:outline-none"
                          aria-label="تعديل اسم القالب"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRename(tpl.id)}
                          className="p-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
                          title="حفظ الاسم"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingTemplateId(null)}
                          className="p-1 rounded-lg bg-stone-800 text-stone-300 hover:text-white"
                          title="إلغاء"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <h6 className="text-xs font-bold text-stone-100 line-clamp-1 flex-1">
                        {tpl.templateName}
                      </h6>
                    )}

                    <span className="text-xs font-mono font-black text-amber-400 shrink-0 tabular-nums">
                      {tpl.price} ج.م
                    </span>
                  </div>

                  <p className="text-[11px] text-stone-400 line-clamp-1">
                    {tpl.name || tpl.subtitle}
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1 text-[10px] text-stone-400 bg-stone-950 border border-stone-800 px-2 py-0.5 rounded-md truncate">
                      <Layers className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                      <span className="truncate">{sec?.name || tpl.sectionId}</span>
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      {(tpl.colors || []).slice(0, 4).map((c, idx) => (
                        <span
                          key={`${tpl.id}-clr-${idx}`}
                          title={c.name}
                          className="w-3 h-3 rounded-full border border-stone-600 inline-block"
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 pt-2 border-t border-stone-800/80">
                  <button
                    id={`apply-template-btn-${tpl.id}`}
                    type="button"
                    onClick={() => onApplyTemplate(tpl)}
                    className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
                      isSelected
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-amber-500 hover:bg-amber-400 text-black'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                    <span>{isSelected ? 'إعادة تعبئة' : 'تطبيق القالب'}</span>
                  </button>

                  <button
                    id={`rename-template-btn-${tpl.id}`}
                    type="button"
                    onClick={() => {
                      setRenamingTemplateId(tpl.id);
                      setRenameValue(tpl.templateName);
                    }}
                    className="p-1.5 rounded-lg bg-stone-950 hover:bg-stone-800 border border-stone-800 text-stone-300 hover:text-amber-400 transition-colors"
                    title="تعديل اسم القالب"
                    aria-label={`تعديل اسم القالب ${tpl.templateName}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  <button
                    id={`delete-template-btn-${tpl.id}`}
                    type="button"
                    onClick={() => handleDeleteTemplate(tpl)}
                    className="p-1.5 rounded-lg bg-stone-950 hover:bg-rose-950/60 border border-stone-800 hover:border-rose-800/50 text-stone-400 hover:text-rose-400 transition-colors"
                    title="حذف القالب"
                    aria-label={`حذف القالب ${tpl.templateName}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
