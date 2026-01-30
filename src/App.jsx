import React, { useState, useEffect, useMemo } from 'react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend 
} from 'recharts';
import { 
  Table as TableIcon, Plus, Trash2, Download, 
  Search, Filter, CheckSquare, Square,
  TrendingUp, Archive, Building2, Package, AlertTriangle,
  Calendar, X, Save, PlusCircle, FileText, Database, Settings,
  Tags
} from 'lucide-react';

// --- Constants & Config ---
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1', '#14b8a6'];

const generateId = () => Math.random().toString(36).substr(2, 9);

const formatMoney = (amount) => {
  return new Intl.NumberFormat('zh-TW', { minimumFractionDigits: 0 }).format(amount);
};

// --- Sub-Components (Moved Outside to fix Focus Issue) ---

// 1. Master Data Management Modal
const MasterDataModal = ({ 
  isOpen, onClose, 
  vendors, setVendors, 
  products, setProducts, 
  categories, setCategories,
  onDelete 
}) => {
  if (!isOpen) return null;
  const [newItem, setNewItem] = useState({ vendor: '', product: '', category: '' });

  const handleAdd = (type, value) => {
    if (!value) return;
    if (type === 'vendor' && !vendors.includes(value)) setVendors([...vendors, value]);
    if (type === 'product' && !products.includes(value)) setProducts([...products, value]);
    if (type === 'category' && !categories.includes(value)) setCategories([...categories, value]);
    setNewItem(prev => ({ ...prev, [type]: '' }));
  };

  return (
    <div className="fixed inset-0 bg-slate-900 bg-opacity-70 flex items-center justify-center z-50 animate-in fade-in duration-200 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-5xl flex flex-col max-h-[85vh]">
        <div className="bg-slate-800 text-white p-4 rounded-t-lg flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2">
            <Database size={20} className="text-blue-400" />
            <h3 className="text-lg font-bold">基礎資料管理</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        
        <div className="flex-1 overflow-auto p-6 bg-slate-50 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Vendors List */}
          <MasterDataColumn 
            title="常用廠商" 
            icon={<Building2 size={16}/>} 
            data={vendors} 
            value={newItem.vendor}
            onChange={(v) => setNewItem({...newItem, vendor: v})}
            onAdd={() => handleAdd('vendor', newItem.vendor)}
            onDelete={(v) => onDelete('vendor', v)}
          />

          {/* Categories List (New) */}
          <MasterDataColumn 
            title="收支分類" 
            icon={<Tags size={16}/>} 
            data={categories} 
            value={newItem.category}
            onChange={(v) => setNewItem({...newItem, category: v})}
            onAdd={() => handleAdd('category', newItem.category)}
            onDelete={(v) => onDelete('category', v)}
          />

          {/* Products List */}
          <MasterDataColumn 
            title="常用商品" 
            icon={<Package size={16}/>} 
            data={products} 
            value={newItem.product}
            onChange={(v) => setNewItem({...newItem, product: v})}
            onAdd={() => handleAdd('product', newItem.product)}
            onDelete={(v) => onDelete('product', v)}
          />
        </div>
      </div>
    </div>
  );
};

const MasterDataColumn = ({ title, icon, data, value, onChange, onAdd, onDelete }) => (
  <div className="flex-1 bg-white p-4 rounded shadow-sm border border-slate-200 flex flex-col h-full max-h-96">
    <h4 className="font-bold text-slate-700 mb-3 flex items-center gap-2">{icon} {title}</h4>
    <div className="flex gap-2 mb-3">
      <input 
        type="text" 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`輸入${title}...`}
        className="flex-1 p-2 border border-slate-300 rounded text-sm focus:outline-none focus:border-blue-500"
      />
      <button 
        onClick={onAdd}
        className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 whitespace-nowrap"
      >
        新增
      </button>
    </div>
    <ul className="space-y-2 overflow-y-auto flex-1 pr-2">
      {data.map(v => (
        <li key={v} className="flex justify-between items-center p-2 bg-slate-50 rounded text-sm group hover:bg-slate-100">
          <span className="truncate" title={v}>{v}</span>
          <button onClick={() => onDelete(v)} className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
            <X size={14} />
          </button>
        </li>
      ))}
      {data.length === 0 && <li className="text-slate-400 text-xs text-center p-4">暫無資料</li>}
    </ul>
  </div>
);

// 2. New Order Modal
const NewOrderModal = ({ 
  isOpen, onClose, onSubmit, 
  vendors, setVendors, 
  products, setProducts, 
  categories 
}) => {
  if (!isOpen) return null;

  const [header, setHeader] = useState({
    date: new Date().toISOString().split('T')[0],
    vendor: ''
  });
  
  const [items, setItems] = useState([
    { id: Date.now(), product: '', category: categories[0] || '', quantity: 1, unitPrice: 0 }
  ]);

  const handleHeaderChange = (field, value) => setHeader(prev => ({ ...prev, [field]: value }));
  
  const handleItemChange = (id, field, value) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const addItem = () => {
    setItems(prev => [...prev, { id: Date.now(), product: '', category: categories[0] || '', quantity: 1, unitPrice: 0 }]);
  };

  const removeItem = (id) => {
    if (items.length > 1) setItems(prev => prev.filter(item => item.id !== id));
  };

  const calculateTotal = () => items.reduce((acc, item) => acc + (Number(item.quantity) * Number(item.unitPrice)), 0);

  const handleSubmit = () => {
    if (!header.vendor.trim()) { alert('請輸入廠商名稱'); return; }
    
    // Auto-save new master data
    if (!vendors.includes(header.vendor)) setVendors(prev => [...prev, header.vendor]);
    
    const newProducts = [];
    const newRows = items.map(item => {
      if (item.product && !products.includes(item.product) && !newProducts.includes(item.product)) {
        newProducts.push(item.product);
      }
      return {
        id: generateId(),
        selected: false,
        date: header.date,
        vendor: header.vendor,
        product: item.product || '未命名商品',
        category: item.category,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        amount: Number(item.quantity) * Number(item.unitPrice),
        status: 'posted'
      };
    });

    if (newProducts.length > 0) setProducts(prev => [...prev, ...newProducts]);
    
    onSubmit(newRows);
  };

  return (
    <div className="fixed inset-0 bg-slate-900 bg-opacity-70 flex items-center justify-center z-50 animate-in fade-in duration-200 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl flex flex-col max-h-[90vh]">
        <div className="bg-slate-800 text-white p-4 rounded-t-lg flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2">
            <FileText size={20} className="text-blue-400" />
            <h3 className="text-lg font-bold">建立採購單據</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 overflow-auto flex-1 bg-slate-50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 bg-white p-4 rounded border border-slate-200 shadow-sm">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">採購日期</label>
              <input 
                type="date" 
                value={header.date}
                onChange={(e) => handleHeaderChange('date', e.target.value)}
                className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">廠商名稱 (可選或輸入)</label>
              <div className="relative">
                <Building2 size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" 
                  list="vendor-list-modal" 
                  placeholder="例如：永豐餘造紙..."
                  value={header.vendor}
                  onChange={(e) => handleHeaderChange('vendor', e.target.value)}
                  className="w-full pl-10 p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-slate-800"
                  autoFocus
                />
                <datalist id="vendor-list-modal">
                  {vendors.map(v => <option key={v} value={v} />)}
                </datalist>
              </div>
            </div>
          </div>

          <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden mb-2">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-100 text-slate-600 text-xs uppercase font-bold">
                <tr>
                  <th className="p-3 w-12 text-center">#</th>
                  <th className="p-3">品名規格</th>
                  <th className="p-3 w-32">分類</th>
                  <th className="p-3 w-24 text-right">數量</th>
                  <th className="p-3 w-32 text-right">單價</th>
                  <th className="p-3 w-32 text-right">小計</th>
                  <th className="p-3 w-12"></th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {items.map((item, idx) => (
                  <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-2 text-center text-slate-400">{idx + 1}</td>
                    <td className="p-2">
                      <input 
                        type="text"
                        list="product-list-modal"
                        placeholder="選擇或輸入..."
                        value={item.product}
                        onChange={(e) => handleItemChange(item.id, 'product', e.target.value)}
                        className="w-full p-1.5 border border-slate-300 rounded focus:border-blue-500 focus:outline-none"
                      />
                      <datalist id="product-list-modal">
                          {products.map(p => <option key={p} value={p} />)}
                      </datalist>
                    </td>
                    <td className="p-2">
                      <select 
                        value={item.category}
                        onChange={(e) => handleItemChange(item.id, 'category', e.target.value)}
                        className="w-full p-1.5 border border-slate-300 rounded focus:border-blue-500 focus:outline-none text-xs"
                      >
                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </td>
                    <td className="p-2">
                      <input 
                        type="number" 
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)}
                        className="w-full p-1.5 border border-slate-300 rounded focus:border-blue-500 focus:outline-none text-right font-mono"
                      />
                    </td>
                    <td className="p-2">
                      <input 
                        type="number" 
                        min="0"
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(item.id, 'unitPrice', e.target.value)}
                        className="w-full p-1.5 border border-slate-300 rounded focus:border-blue-500 focus:outline-none text-right font-mono"
                      />
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-slate-700">
                      {formatMoney(Number(item.quantity) * Number(item.unitPrice))}
                    </td>
                    <td className="p-2 text-center">
                      <button 
                        onClick={() => removeItem(item.id)}
                        className="text-slate-300 hover:text-red-500 transition-colors"
                        disabled={items.length === 1}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button 
              onClick={addItem}
              className="w-full py-3 text-sm text-blue-600 font-bold bg-blue-50 hover:bg-blue-100 transition-colors flex items-center justify-center gap-2"
            >
              <PlusCircle size={16} /> 新增品項明細
            </button>
          </div>
        </div>

        <div className="bg-white p-4 border-t border-slate-200 shrink-0 flex justify-between items-center">
          <div className="flex items-baseline gap-2">
            <span className="text-slate-500 text-sm font-bold">本單總計:</span>
            <span className="text-2xl font-bold text-blue-600 font-mono">${formatMoney(calculateTotal())}</span>
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="px-6 py-2.5 rounded text-slate-600 font-bold hover:bg-slate-100 transition-colors">
              取消
            </button>
            <button onClick={handleSubmit} className="px-6 py-2.5 rounded bg-blue-600 text-white font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 hover:shadow-xl transition-all flex items-center gap-2">
              <Save size={18} /> 確認入帳
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// 3. Confirmation Modal
const ConfirmModal = ({ deleteModal, onClose, onConfirm, data }) => {
  if (!deleteModal.isOpen) return null;
  const isBatch = deleteModal.type === 'batch';
  const count = deleteModal.type === 'batch' && data ? data.filter(r => r.selected).length : 1;
  
  let message = '';
  if (deleteModal.type === 'batch') message = `確定要刪除已勾選的 ${count} 筆資料嗎？`;
  else if (deleteModal.type === 'single') message = '確定要刪除此筆資料嗎？';
  else if (deleteModal.type === 'vendor') message = `確定要移除廠商 "${deleteModal.targetId}" 嗎？`;
  else if (deleteModal.type === 'product') message = `確定要移除商品 "${deleteModal.targetId}" 嗎？`;
  else if (deleteModal.type === 'category') message = `確定要移除分類 "${deleteModal.targetId}" 嗎？`;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] animate-in fade-in duration-200">
      <div className="bg-white rounded-lg shadow-xl w-96 p-6">
        <div className="flex items-center gap-3 mb-4 text-red-600">
          <div className="p-2 bg-red-100 rounded-full"><AlertTriangle size={24} /></div>
          <h3 className="text-lg font-bold">確認刪除</h3>
        </div>
        <p className="text-slate-600 mb-6 font-medium">
          {message}
          <br /><span className="text-sm text-slate-400 font-normal mt-1 block">此動作無法復原。</span>
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-slate-600 hover:bg-slate-100 font-medium rounded">取消</button>
          <button onClick={onConfirm} className="px-4 py-2 bg-red-600 text-white font-medium rounded hover:bg-red-700 shadow-sm">確認刪除</button>
        </div>
      </div>
    </div>
  );
};

// 4. Data Grid
const DataGrid = ({ 
  data, filteredData, categories, vendors, products,
  filterText, setFilterText, 
  dateRange, setDateRange, 
  onCellChange, onSelectRow, onSelectAll, onDeleteRow, 
  selectAll, selectedStats, stats 
}) => (
  <div className="flex-1 flex flex-col min-h-0 bg-white border border-slate-300 shadow-sm relative">
    <div className="min-h-12 bg-slate-50 border-b border-slate-300 flex flex-wrap items-center px-4 py-2 justify-between gap-y-2 select-none">
      <div className="flex flex-wrap items-center gap-2 md:gap-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="搜尋廠商/品名..." 
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="pl-9 pr-4 py-1.5 text-sm border border-slate-300 rounded bg-white focus:ring-1 focus:ring-slate-500 focus:border-slate-500 w-48 md:w-64"
          />
        </div>
        <div className="h-6 w-px bg-slate-300 hidden md:block"></div>
        <div className="flex items-center gap-2 bg-white border border-slate-300 rounded px-2 py-1">
          <Calendar size={14} className="text-slate-500" />
          <input type="date" value={dateRange.start} onChange={(e) => setDateRange(prev => ({...prev, start: e.target.value}))} className="text-xs border-none focus:ring-0 text-slate-600 p-0 w-24 md:w-auto" />
          <span className="text-slate-400">-</span>
          <input type="date" value={dateRange.end} onChange={(e) => setDateRange(prev => ({...prev, end: e.target.value}))} className="text-xs border-none focus:ring-0 text-slate-600 p-0 w-24 md:w-auto" />
          {(dateRange.start || dateRange.end) && <button onClick={() => setDateRange({start: '', end: ''})} className="ml-1 p-0.5 text-slate-400 hover:text-red-500"><AlertTriangle size={12} className="rotate-180" /></button>}
        </div>
      </div>
      <div className="flex items-center gap-2">
         <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">顯示: {filteredData.length} / {data.length} 筆</span>
         {selectedStats.count > 0 && <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded font-mono ml-2">已選 {selectedStats.count} 筆 (${formatMoney(selectedStats.total)})</span>}
      </div>
    </div>

    <div className="overflow-auto flex-1 relative">
      <table className="w-full text-left border-collapse min-w-[1000px]">
        <thead className="bg-slate-800 text-slate-200 sticky top-0 z-10 text-xs uppercase tracking-wide">
          <tr>
            <th className="w-10 p-2 text-center border-r border-slate-600"><button onClick={onSelectAll} className="hover:text-white">{selectAll ? <CheckSquare size={16} /> : <Square size={16} />}</button></th>
            <th className="w-28 p-2 border-r border-slate-600">進貨日期</th>
            <th className="w-40 p-2 border-r border-slate-600">廠商名稱</th>
            <th className="w-48 p-2 border-r border-slate-600">品名規格</th>
            <th className="w-28 p-2 border-r border-slate-600">分類</th>
            <th className="w-24 p-2 text-right border-r border-slate-600">數量</th>
            <th className="w-28 p-2 text-right border-r border-slate-600">單價</th>
            <th className="w-32 p-2 text-right border-r border-slate-600 bg-slate-900">總金額</th>
            <th className="w-24 p-2 text-center border-r border-slate-600">狀態</th>
            <th className="w-12 p-2 text-center">操作</th>
          </tr>
        </thead>
        <tbody className="text-sm font-mono text-slate-700">
          {filteredData.map((row, idx) => (
            <tr key={row.id} className={`group border-b border-slate-200 hover:bg-blue-50 transition-colors ${row.selected ? 'bg-blue-100/50' : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-50')}`}>
              <td className="p-2 text-center border-r border-slate-200"><button onClick={() => onSelectRow(row.id)} className="text-slate-400 hover:text-blue-600">{row.selected ? <CheckSquare size={16} className="text-blue-600" /> : <Square size={16} />}</button></td>
              <td className="p-0 border-r border-slate-200"><input type="date" value={row.date} onChange={(e) => onCellChange(row.id, 'date', e.target.value)} className="w-full h-full p-2 bg-transparent focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500" /></td>
              <td className="p-0 border-r border-slate-200"><div className="relative h-full"><input type="text" list="grid-vendor-list" value={row.vendor} onChange={(e) => onCellChange(row.id, 'vendor', e.target.value)} className="w-full h-full p-2 bg-transparent focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500 font-medium text-slate-800" /></div></td>
              <td className="p-0 border-r border-slate-200"><div className="relative h-full"><input type="text" list="grid-product-list" value={row.product} onChange={(e) => onCellChange(row.id, 'product', e.target.value)} className="w-full h-full p-2 bg-transparent focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500" /></div></td>
              <td className="p-0 border-r border-slate-200"><select value={row.category} onChange={(e) => onCellChange(row.id, 'category', e.target.value)} className="w-full h-full p-2 bg-transparent focus:bg-white focus:outline-none cursor-pointer text-xs">{categories.map(c => <option key={c} value={c}>{c}</option>)}</select></td>
              <td className="p-0 border-r border-slate-200"><input type="number" min="1" value={row.quantity} onChange={(e) => onCellChange(row.id, 'quantity', e.target.value)} className="w-full h-full pr-2 text-right bg-transparent focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500 font-bold text-blue-600" /></td>
              <td className="p-0 border-r border-slate-200"><input type="number" value={row.unitPrice} onChange={(e) => onCellChange(row.id, 'unitPrice', e.target.value)} className="w-full h-full pr-2 text-right bg-transparent focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500" /></td>
              <td className="p-2 text-right border-r border-slate-200 font-bold text-slate-900 bg-slate-50">{formatMoney(row.amount)}</td>
              <td className="p-2 text-center border-r border-slate-200"><button onClick={() => onCellChange(row.id, 'status', row.status === 'posted' ? 'draft' : 'posted')} className={`text-[10px] px-1.5 py-0.5 rounded border cursor-pointer hover:opacity-80 ${row.status === 'posted' ? 'border-green-300 text-green-700 bg-green-50' : 'border-amber-300 text-amber-700 bg-amber-50'}`}>{row.status === 'posted' ? '已入帳' : '草稿'}</button></td>
              <td className="p-2 text-center"><button onClick={() => onDeleteRow(row.id)} className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"><Trash2 size={16} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <div className="h-10 bg-slate-800 text-white text-xs flex items-center px-4 justify-between border-t border-slate-900 shrink-0">
      <div className="flex gap-4 items-center">
        <span className="bg-slate-700 px-2 py-1 rounded">總筆數: {data.length}</span>
        {(filterText || dateRange.start || dateRange.end) && <span className="bg-blue-900 text-blue-200 px-2 py-1 rounded">篩選中: {filteredData.length} 筆</span>}
      </div>
      <div className="flex gap-6 font-mono text-sm items-center">
        <div className="pl-4 border-l border-slate-600"><span className="text-blue-300 font-bold">目前列表總額 (已入帳): </span><span className="text-xl font-bold text-white ml-2">${formatMoney(stats.totalAmount)}</span></div>
      </div>
    </div>
    
    <datalist id="grid-vendor-list">{vendors.map(v => <option key={v} value={v} />)}</datalist>
    <datalist id="grid-product-list">{products.map(p => <option key={p} value={p} />)}</datalist>
  </div>
);

// 5. Analytics Panel
const AnalyticsPanel = ({ filteredData, savedVendors, dateRange }) => {
  const [selectedVendor, setSelectedVendor] = useState('All');
  
  const postedData = filteredData.filter(d => d.status === 'posted');
  const vendorData = selectedVendor === 'All' ? postedData : postedData.filter(d => d.vendor === selectedVendor);
  
  const totalAmount = vendorData.reduce((acc, c) => acc + Number(c.amount), 0);
  const avgAmount = vendorData.length > 0 ? Math.round(totalAmount / vendorData.length) : 0;
  
  const chartData = useMemo(() => {
    const group = {};
    vendorData.forEach(t => {
      if (!group[t.category]) group[t.category] = 0;
      group[t.category] += Number(t.amount);
    });
    return Object.keys(group).map(k => ({ name: k, value: group[k] }));
  }, [vendorData]);

  const productStats = useMemo(() => {
    const group = {};
    vendorData.forEach(t => {
      if (!group[t.product]) group[t.product] = { qty: 0, amount: 0, count: 0 };
      group[t.product].qty += Number(t.quantity);
      group[t.product].amount += Number(t.amount);
      group[t.product].count += 1;
    });
    return Object.keys(group).map(k => ({
      name: k,
      qty: group[k].qty,
      amount: group[k].amount,
      avgPrice: Math.round(group[k].amount / group[k].qty)
    })).sort((a, b) => b.amount - a.amount);
  }, [vendorData]);

  return (
    <div className="flex-1 overflow-auto bg-slate-100 p-4 space-y-4">
      <div className="flex items-center justify-between gap-4 bg-white p-3 rounded border border-slate-200 shadow-sm">
         <div className="flex items-center gap-2">
           <Building2 size={16} className="text-slate-500"/>
           <span className="text-sm font-bold text-slate-700">廠商篩選:</span>
           <select 
             value={selectedVendor} 
             onChange={(e) => setSelectedVendor(e.target.value)}
             className="p-1.5 border border-slate-300 rounded text-sm focus:outline-none focus:border-blue-500 font-bold text-blue-800"
           >
             <option value="All">全部廠商 (All)</option>
             {savedVendors.map(v => <option key={v} value={v}>{v}</option>)}
           </select>
         </div>
         {(dateRange.start || dateRange.end) && (
            <span className="text-xs text-slate-400">
              區間: {dateRange.start || '...'} ~ {dateRange.end || '...'}
            </span>
         )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded shadow border border-slate-200">
            <h4 className="text-sm font-bold text-slate-500 uppercase">
              {selectedVendor === 'All' ? '總採購金額 (已入帳)' : `${selectedVendor} - 採購總額`}
            </h4>
            <div className="mt-2 text-3xl font-mono font-bold text-slate-800">${formatMoney(totalAmount)}</div>
        </div>
        <div className="bg-white p-4 rounded shadow border border-slate-200">
            <h4 className="text-sm font-bold text-slate-500 uppercase">平均客單價</h4>
            <div className="mt-2 text-3xl font-mono font-bold text-blue-600">${formatMoney(avgAmount)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-[500px]">
         <div className="bg-white p-4 rounded shadow border border-slate-200 flex flex-col">
            <h4 className="font-bold text-slate-700 mb-4 flex items-center gap-2"><PieChart size={16} /> 成本分類占比</h4>
            <div className="flex-1">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie 
                      data={chartData} cx="50%" cy="50%" outerRadius={80} fill="#8884d8" dataKey="value" 
                      label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(value) => `$${formatMoney(value)}`} />
                  </PieChart>
                </ResponsiveContainer>
              ) : <div className="h-full flex items-center justify-center text-slate-400">無數據</div>}
            </div>
         </div>

         <div className="bg-white p-4 rounded shadow border border-slate-200 flex flex-col">
            <h4 className="font-bold text-slate-700 mb-4 flex items-center gap-2"><Package size={16} /> 進貨商品明細 (Top 20)</h4>
            <div className="flex-1 overflow-auto border border-slate-100 rounded">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500 sticky top-0 font-bold">
                  <tr>
                    <th className="p-2 pl-4">品名</th>
                    <th className="p-2 text-right">總數量</th>
                    <th className="p-2 text-right">均價</th>
                    <th className="p-2 text-right pr-4">總金額</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productStats.length > 0 ? productStats.slice(0, 20).map((p, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-2 pl-4 font-medium text-slate-700">{p.name}</td>
                      <td className="p-2 text-right text-slate-500 font-mono">{p.qty}</td>
                      <td className="p-2 text-right text-slate-500 font-mono">${formatMoney(p.avgPrice)}</td>
                      <td className="p-2 text-right pr-4 font-mono font-bold text-blue-600">${formatMoney(p.amount)}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan="4" className="p-8 text-center text-slate-400">尚無交易紀錄</td></tr>
                  )}
                </tbody>
              </table>
            </div>
         </div>
      </div>
    </div>
  );
};


// --- MAIN COMPONENT ---
export default function App() {
  // --- State ---
  const [data, setData] = useState(() => {
    const saved = localStorage.getItem('erp_ledger_data_v8'); 
    return saved ? JSON.parse(saved) : [
      { 
        id: '1', selected: false, date: '2023-10-25', 
        vendor: '永豐餘造紙', product: 'A4 再生紙 (箱)', 
        category: '原物料', quantity: 50, unitPrice: 300, 
        amount: 15000, status: 'posted' 
      },
      { 
        id: '2', selected: false, date: '2023-10-25', 
        vendor: '統一速達', product: '月結運費 (北區)', 
        category: '物流運輸', quantity: 1, unitPrice: 3200, 
        amount: 3200, status: 'posted' 
      },
    ];
  });

  // Master Data State
  const [savedVendors, setSavedVendors] = useState(() => {
    const saved = localStorage.getItem('erp_vendors');
    return saved ? JSON.parse(saved) : ['永豐餘造紙', '統一速達', '順發3C', 'PChome企業專區', 'Costco'];
  });

  const [savedProducts, setSavedProducts] = useState(() => {
    const saved = localStorage.getItem('erp_products');
    return saved ? JSON.parse(saved) : ['A4 再生紙 (箱)', '羅技無線滑鼠', '衛生紙 (大包裝)', '三號電池 (12入)'];
  });

  const [savedCategories, setSavedCategories] = useState(() => {
    const saved = localStorage.getItem('erp_categories');
    return saved ? JSON.parse(saved) : ['原物料', '辦公用品', '人事成本', '差旅費', '物流運輸', '設備維護', '其他支出', '營業收入'];
  });

  const [viewMode, setViewMode] = useState('grid');
  
  // Search & Filter State
  const [filterText, setFilterText] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' }); 
  const [selectAll, setSelectAll] = useState(false);
  
  // Modal States
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, type: 'single', targetId: null });
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isMasterDataModalOpen, setIsMasterDataModalOpen] = useState(false);

  // Persistence
  useEffect(() => { localStorage.setItem('erp_ledger_data_v8', JSON.stringify(data)); }, [data]);
  useEffect(() => { localStorage.setItem('erp_vendors', JSON.stringify(savedVendors)); }, [savedVendors]);
  useEffect(() => { localStorage.setItem('erp_products', JSON.stringify(savedProducts)); }, [savedProducts]);
  useEffect(() => { localStorage.setItem('erp_categories', JSON.stringify(savedCategories)); }, [savedCategories]);

  // --- Derived Data ---
  const filteredData = useMemo(() => {
    return data.filter(item => {
      const matchesText = 
        (item.vendor && item.vendor.toLowerCase().includes(filterText.toLowerCase())) ||
        (item.product && item.product.toLowerCase().includes(filterText.toLowerCase())) ||
        item.category.includes(filterText) || 
        item.date.includes(filterText);

      let matchesDate = true;
      if (dateRange.start) matchesDate = matchesDate && item.date >= dateRange.start;
      if (dateRange.end) matchesDate = matchesDate && item.date <= dateRange.end;

      return matchesText && matchesDate;
    });
  }, [data, filterText, dateRange]);

  const selectedStats = useMemo(() => {
    const selected = data.filter(r => r.selected);
    return selected.reduce((acc, curr) => {
      acc.count += 1;
      acc.total += Number(curr.amount);
      return acc;
    }, { count: 0, total: 0 });
  }, [data]);

  const stats = useMemo(() => {
    return filteredData.reduce((acc, curr) => {
      if (curr.status === 'posted') {
        acc.totalAmount += Number(curr.amount);
      }
      return acc;
    }, { totalAmount: 0 });
  }, [filteredData]);

  // --- Handlers ---

  const handleCellChange = (id, field, value) => {
    setData(prev => prev.map(row => {
      if (row.id === id) {
        const updates = { [field]: value };
        if (field === 'quantity' || field === 'unitPrice') {
           const qty = field === 'quantity' ? Number(value) : Number(row.quantity);
           const price = field === 'unitPrice' ? Number(value) : Number(row.unitPrice);
           updates.amount = qty * price;
        }
        return { ...row, ...updates };
      }
      return row;
    }));
  };

  const handleSelectRow = (id) => {
    setData(prev => prev.map(row => row.id === id ? { ...row, selected: !row.selected } : row));
  };

  const handleSelectAll = () => {
    const newState = !selectAll;
    setSelectAll(newState);
    const visibleIds = new Set(filteredData.map(r => r.id));
    setData(prev => prev.map(row => 
      visibleIds.has(row.id) ? { ...row, selected: newState } : row
    ));
  };

  // --- Deletion Logic ---
  const promptBatchDelete = () => {
    const count = data.filter(r => r.selected).length;
    if (count === 0) return;
    setDeleteModal({ isOpen: true, type: 'batch', targetId: null });
  };

  const promptRowDelete = (id) => {
    setDeleteModal({ isOpen: true, type: 'single', targetId: id });
  };
  
  const promptMasterDelete = (type, id) => {
    setDeleteModal({ isOpen: true, type, targetId: id });
  };

  const confirmDelete = () => {
    const { type, targetId } = deleteModal;
    if (type === 'batch') {
      setData(prev => prev.filter(r => !r.selected));
      setSelectAll(false);
    } else if (type === 'single') {
      setData(prev => prev.filter(r => r.id !== targetId));
    } else if (type === 'vendor') {
      setSavedVendors(prev => prev.filter(v => v !== targetId));
    } else if (type === 'product') {
      setSavedProducts(prev => prev.filter(p => p !== targetId));
    } else if (type === 'category') {
      setSavedCategories(prev => prev.filter(c => c !== targetId));
    }
    setDeleteModal({ isOpen: false, type: 'single', targetId: null });
  };

  const handleExportCSV = () => {
    const headers = ['ID,日期,廠商名稱,品名,分類,數量,單價,總金額,狀態'];
    const rows = filteredData.map(r => 
      `${r.id},${r.date},${r.vendor},${r.product},${r.category},${r.quantity},${r.unitPrice},${r.amount},${r.status}`
    );
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const fileName = filterText || dateRange.start || dateRange.end
      ? `Purchase_Order_Filtered_${new Date().toISOString().slice(0,10)}.csv`
      : `Purchase_Order_All_${new Date().toISOString().slice(0,10)}.csv`;
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="h-screen w-full bg-slate-100 flex flex-col overflow-hidden font-sans text-slate-900">
      <header className="h-14 bg-slate-900 flex items-center justify-between px-4 shadow-md z-20 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-blue-600 rounded text-white"><Archive size={20} /></div>
          <div>
            <h1 className="text-white font-bold text-lg leading-tight tracking-wide">ERP 採購管理系統</h1>
            <p className="text-slate-400 text-[10px] tracking-wider uppercase">v5.2.0 | Stable Input</p>
          </div>
        </div>
        <div className="flex bg-slate-800 rounded p-1">
          <button onClick={() => setViewMode('grid')} className={`px-4 py-1.5 text-xs font-bold rounded flex items-center gap-2 transition-all ${viewMode === 'grid' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}><TableIcon size={14} /> 採購清單</button>
          <button onClick={() => setViewMode('analysis')} className={`px-4 py-1.5 text-xs font-bold rounded flex items-center gap-2 transition-all ${viewMode === 'analysis' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}><TrendingUp size={14} /> 成本分析</button>
        </div>
      </header>

      <div className="h-14 bg-white border-b border-slate-200 flex items-center px-4 gap-2 shadow-sm flex-shrink-0">
        <button onClick={() => setIsAddModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded shadow-sm transition-colors"><Plus size={16} /> 建立採購單</button>
        <div className="h-8 w-px bg-slate-200 mx-2"></div>
        <button onClick={() => setIsMasterDataModalOpen(true)} className="flex items-center gap-2 px-3 py-2 text-slate-600 hover:bg-slate-100 text-sm font-medium rounded transition-colors"><Database size={16} /> 基礎資料管理</button>
        <button onClick={promptBatchDelete} disabled={selectedStats.count === 0} className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded transition-colors ${selectedStats.count > 0 ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'text-slate-300 cursor-not-allowed'}`}><Trash2 size={16} /> 刪除已選 ({selectedStats.count})</button>
        <button onClick={handleExportCSV} className="flex items-center gap-2 px-3 py-2 text-slate-600 hover:bg-slate-100 text-sm font-medium rounded transition-colors"><Download size={16} /> 匯出</button>
        <div className="flex-1"></div>
        <div className="flex items-center gap-2 text-slate-500 text-xs px-3 py-1 bg-slate-100 rounded border border-slate-200"><Filter size={12} /><span>年度採購紀錄</span></div>
      </div>

      {viewMode === 'grid' ? (
        <DataGrid 
          data={data} 
          filteredData={filteredData} 
          categories={savedCategories} 
          vendors={savedVendors}
          products={savedProducts}
          filterText={filterText}
          setFilterText={setFilterText}
          dateRange={dateRange}
          setDateRange={setDateRange}
          onCellChange={handleCellChange}
          onSelectRow={handleSelectRow}
          onSelectAll={handleSelectAll}
          onDeleteRow={promptRowDelete}
          selectAll={selectAll}
          selectedStats={selectedStats}
          stats={stats}
        />
      ) : (
        <AnalyticsPanel 
          filteredData={filteredData} 
          savedVendors={savedVendors}
          dateRange={dateRange}
        />
      )}
      
      <NewOrderModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={(newRows) => {
          setData(prev => [...newRows, ...prev]);
          setIsAddModalOpen(false);
        }}
        vendors={savedVendors}
        setVendors={setSavedVendors}
        products={savedProducts}
        setProducts={setSavedProducts}
        categories={savedCategories}
      />
      
      <MasterDataModal 
        isOpen={isMasterDataModalOpen}
        onClose={() => setIsMasterDataModalOpen(false)}
        vendors={savedVendors}
        setVendors={setSavedVendors}
        products={savedProducts}
        setProducts={setSavedProducts}
        categories={savedCategories}
        setCategories={setSavedCategories}
        onDelete={promptMasterDelete}
      />
      
      <ConfirmModal 
        deleteModal={deleteModal}
        onClose={() => setDeleteModal({ isOpen: false, type: 'single', targetId: null })}
        onConfirm={confirmDelete}
        data={data}
      />
    </div>
  );
}