import React, { useState } from 'react';
import { FunctionalRequirement, RequirementPriority } from '../../types';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/StatusBadge';
import { Modal } from '../common/Modal';
import { showToast } from '../../hooks/useToast';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Search,
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  Save,
  Check
} from 'lucide-react';

export interface FunctionalRequirementsProps {
  requirements: FunctionalRequirement[];
  onUpdateRequirements?: (updated: FunctionalRequirement[]) => void;
}

export const FunctionalRequirements: React.FC<FunctionalRequirementsProps> = ({
  requirements,
  onUpdateRequirements
}) => {
  const [reqs, setReqs] = useState<FunctionalRequirement[]>(requirements);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedPriority, setSelectedPriority] = useState<string>('ALL');

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingReq, setEditingReq] = useState<FunctionalRequirement | null>(null);
  const [deletingReq, setDeletingReq] = useState<FunctionalRequirement | null>(null);

  // Form fields for Add / Edit
  const [formTitle, setFormTitle] = useState('');
  const [formStatement, setFormStatement] = useState('');
  const [formCategory, setFormCategory] = useState('User Management');
  const [formPriority, setFormPriority] = useState<RequirementPriority>('High');
  const [formCriteria, setFormCriteria] = useState('');

  const categories = ['ALL', ...Array.from(new Set(reqs.map((r) => r.category)))];

  const filtered = reqs.filter((req) => {
    const matchesSearch =
      req.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.statement.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || req.category === selectedCategory;
    const matchesPriority = selectedPriority === 'ALL' || req.priority === selectedPriority;
    return matchesSearch && matchesCategory && matchesPriority;
  });

  const handleOpenAdd = () => {
    setFormTitle('');
    setFormStatement('');
    setFormCategory('User Management');
    setFormPriority('High');
    setFormCriteria('User identity is verified via OAuth2\nSession token expires after 15 minutes');
    setIsAddModalOpen(true);
  };

  const handleSaveAdd = () => {
    if (!formTitle.trim() || !formStatement.trim()) {
      showToast({ title: 'Validation Error', description: 'Title and Statement are required.', type: 'error' });
      return;
    }

    const newReq: FunctionalRequirement = {
      id: `FR-${String(reqs.length + 1).padStart(3, '0')}`,
      title: formTitle,
      statement: formStatement,
      category: formCategory,
      priority: formPriority,
      status: 'Approved',
      complexity: 'Medium',
      qualityScore: 92,
      associatedUserStories: [`US-${String(reqs.length + 1).padStart(3, '0')}`],
      acceptanceCriteria: formCriteria.split('\n').filter((c) => c.trim().length > 0),
      dependencies: []
    };

    const updated = [newReq, ...reqs];
    setReqs(updated);
    onUpdateRequirements?.(updated);
    setIsAddModalOpen(false);

    showToast({
      title: 'Requirement Added Successfully',
      description: `Created ${newReq.id}: ${newReq.title}`,
      type: 'success'
    });
  };

  const handleOpenEdit = (req: FunctionalRequirement, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingReq(req);
    setFormTitle(req.title);
    setFormStatement(req.statement);
    setFormCategory(req.category);
    setFormPriority(req.priority);
    setFormCriteria(req.acceptanceCriteria.join('\n'));
  };

  const handleSaveEdit = () => {
    if (!editingReq) return;

    const updated = reqs.map((r) => {
      if (r.id === editingReq.id) {
        return {
          ...r,
          title: formTitle,
          statement: formStatement,
          category: formCategory,
          priority: formPriority,
          acceptanceCriteria: formCriteria.split('\n').filter((c) => c.trim().length > 0)
        };
      }
      return r;
    });

    setReqs(updated);
    onUpdateRequirements?.(updated);
    setEditingReq(null);

    showToast({
      title: 'Requirement Updated',
      description: `Saved changes to ${editingReq.id}.`,
      type: 'success'
    });
  };

  const handleConfirmDelete = () => {
    if (!deletingReq) return;

    const updated = reqs.filter((r) => r.id !== deletingReq.id);
    setReqs(updated);
    onUpdateRequirements?.(updated);

    showToast({
      title: 'Requirement Deleted',
      description: `Removed ${deletingReq.id} from active specifications.`,
      type: 'success'
    });
    setDeletingReq(null);
  };

  return (
    <div className="space-y-4">
      {/* Action and Filters Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-sm">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search requirements (e.g. FR-001, payment, auth)..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-sky-500 focus:ring-1 focus:ring-sky-500/20 transition-all"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <div className="flex items-center gap-1">
            {categories.slice(0, 4).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`text-xs px-2.5 py-1 rounded-lg transition-all cursor-pointer shrink-0 font-medium ${
                  selectedCategory === cat
                    ? 'bg-sky-50 text-sky-700 border border-sky-300 font-semibold shadow-sm'
                    : 'bg-slate-100/80 text-slate-600 hover:text-slate-900 hover:bg-slate-200/80 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-slate-200 shrink-0" />

          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs text-slate-800 rounded-lg px-2.5 py-1 focus:outline-none focus:bg-white focus:border-sky-500 font-mono"
          >
            <option value="ALL">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <Button variant="primary" size="sm" onClick={handleOpenAdd} leftIcon={<Plus className="w-3.5 h-3.5" />}>
            Add Requirement
          </Button>
        </div>
      </div>

      {/* Requirement List */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <Card className="p-8 text-center text-slate-500 text-xs bg-white border border-slate-200">
            No functional requirements found matching your filter criteria.
          </Card>
        ) : (
          filtered.map((req) => {
            const isExpanded = expandedId === req.id;
            const priorityColors: Record<string, string> = {
              High: 'bg-rose-50 text-rose-700 border-rose-200',
              Medium: 'bg-amber-50 text-amber-700 border-amber-200',
              Low: 'bg-slate-100 text-slate-600 border-slate-200'
            };

            return (
              <Card
                key={req.id}
                variant="interactive"
                className={`p-3.5 transition-all bg-white border border-slate-200/80 hover:border-sky-300 ${
                  isExpanded ? 'border-sky-500 ring-1 ring-sky-500/20 shadow-sm' : ''
                }`}
              >
                <div
                  className="flex items-start justify-between gap-4 cursor-pointer"
                  onClick={() => setExpandedId(isExpanded ? null : req.id)}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200 shrink-0">
                      {req.id}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h4 className="text-xs font-bold text-slate-900 font-sans">{req.title}</h4>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-mono font-medium">
                          {req.category}
                        </span>
                        <span className="text-[9px] font-mono text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 font-medium">
                          LLM — Simulated
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed font-sans">{req.statement}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${priorityColors[req.priority] || priorityColors.Low}`}>
                      {req.priority}
                    </span>

                    <StatusBadge status={req.status} size="xs" />

                    <div className="hidden sm:flex items-center gap-1 text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                      <span>{req.qualityScore}%</span>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-1 ml-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleOpenEdit(req, e)}
                        className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                        title="Edit requirement"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeletingReq(req);
                        }}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete requirement"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button className="p-1 text-slate-400 hover:text-slate-800">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5 animate-in fade-in duration-150">
                    <div>
                      <div className="text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1.5 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Acceptance Criteria:
                      </div>
                      <ul className="space-y-1 pl-2 font-sans">
                        {req.acceptanceCriteria.map((ac, idx) => (
                          <li key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                            <span className="text-slate-400 select-none">•</span>
                            <span>{ac}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {req.associatedUserStories && req.associatedUserStories.length > 0 && (
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-[11px] font-mono text-slate-400">Associated Stories:</span>
                        <div className="flex items-center gap-1">
                          {req.associatedUserStories.map((usId) => (
                            <span
                              key={usId}
                              className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200"
                            >
                              {usId}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {(req.dependencies || []).length > 0 && (
                      <div className="flex items-center gap-2 pt-1.5 text-xs text-slate-500">
                        <span className="font-semibold text-slate-800 font-mono">Dependencies:</span>
                        {(req.dependencies || []).map((dep) => (
                          <span key={dep} className="font-mono text-[10px] text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                            {dep}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>

      {/* ADD REQUIREMENT MODAL */}
      {isAddModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsAddModalOpen(false)}
          title="Add New Functional Requirement"
          maxWidth="lg"
        >
          <div className="space-y-3.5 text-xs">
            <div>
              <label className="block font-mono font-medium text-slate-700 mb-1">
                Requirement Title:
              </label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g. Real-time Inventory Reservation"
                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-sky-500 focus:ring-1 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="block font-mono font-medium text-slate-700 mb-1">
                Formal Statement (The system shall...):
              </label>
              <textarea
                value={formStatement}
                onChange={(e) => setFormStatement(e.target.value)}
                rows={3}
                placeholder="The system shall execute atomic multi-warehouse inventory reservation..."
                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-sky-500 focus:ring-1 focus:ring-sky-500/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono font-medium text-slate-700 mb-1">
                  Category:
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:bg-white focus:border-sky-500 font-mono"
                >
                  <option value="User Management">User Management</option>
                  <option value="Catalog & Search">Catalog & Search</option>
                  <option value="Order Processing">Order Processing</option>
                  <option value="Payment & Billing">Payment & Billing</option>
                  <option value="Security & Compliance">Security & Compliance</option>
                </select>
              </div>

              <div>
                <label className="block font-mono font-medium text-slate-700 mb-1">
                  Priority:
                </label>
                <select
                  value={formPriority}
                  onChange={(e) => setFormPriority(e.target.value as 'High' | 'Medium' | 'Low')}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:bg-white focus:border-sky-500 font-mono"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-mono font-medium text-slate-700 mb-1">
                Acceptance Criteria (1 per line):
              </label>
              <textarea
                value={formCriteria}
                onChange={(e) => setFormCriteria(e.target.value)}
                rows={3}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:bg-white focus:border-sky-500 font-mono"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <Button variant="secondary" size="sm" onClick={() => setIsAddModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveAdd} leftIcon={<Check className="w-3.5 h-3.5" />}>
                Create Requirement
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* EDIT REQUIREMENT MODAL */}
      {editingReq && (
        <Modal
          isOpen={true}
          onClose={() => setEditingReq(null)}
          title={`Edit Requirement: ${editingReq.id}`}
          maxWidth="lg"
        >
          <div className="space-y-3.5 text-xs">
            <div>
              <label className="block font-mono font-medium text-slate-700 mb-1">
                Requirement Title:
              </label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:bg-white focus:border-sky-500 font-medium"
              />
            </div>

            <div>
              <label className="block font-mono font-medium text-slate-700 mb-1">
                Formal Statement:
              </label>
              <textarea
                value={formStatement}
                onChange={(e) => setFormStatement(e.target.value)}
                rows={3}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:bg-white focus:border-sky-500 font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono font-medium text-slate-700 mb-1">
                  Category:
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:bg-white focus:border-sky-500 font-mono"
                >
                  <option value="User Management">User Management</option>
                  <option value="Catalog & Search">Catalog & Search</option>
                  <option value="Order Processing">Order Processing</option>
                  <option value="Payment & Billing">Payment & Billing</option>
                  <option value="Security & Compliance">Security & Compliance</option>
                </select>
              </div>

              <div>
                <label className="block font-mono font-medium text-slate-700 mb-1">
                  Priority:
                </label>
                <select
                  value={formPriority}
                  onChange={(e) => setFormPriority(e.target.value as 'High' | 'Medium' | 'Low')}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:bg-white focus:border-sky-500 font-mono"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-mono font-medium text-slate-700 mb-1">
                Acceptance Criteria (1 per line):
              </label>
              <textarea
                value={formCriteria}
                onChange={(e) => setFormCriteria(e.target.value)}
                rows={3}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:bg-white focus:border-sky-500 font-mono"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <Button variant="secondary" size="sm" onClick={() => setEditingReq(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveEdit} leftIcon={<Save className="w-3.5 h-3.5" />}>
                Save Changes
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingReq && (
        <Modal
          isOpen={true}
          onClose={() => setDeletingReq(null)}
          title="Delete Requirement"
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-900 leading-relaxed">
                Are you sure you want to delete <strong>{deletingReq.id} ({deletingReq.title})</strong>?
                This will remove its mapping from test cases and architecture nodes.
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <Button variant="secondary" size="sm" onClick={() => setDeletingReq(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleConfirmDelete}
              >
                Delete
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
