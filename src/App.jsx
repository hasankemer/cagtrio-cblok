İstediğiniz tüm yıl bazlı sıfırlama kuralları ve sürüm etiketi App.jsx dosyasına uygulandı.
Yapılan Değişiklikler
 * Sıfırdan Yıl Bazlı Görünüm (selectedYear):
   * Aidatlar, Ekstralar ve Harcamalar: Seçili yıl dışındaki eski yılların kayıtları özet kartlarında, listelerde ve kategori dağılımında görünmez; her yıl sıfırdan hesaplanır (sadece o yıla tanımlı devir bakiyesi eklenir).
   * Temizlik & Asansör Kayıtları: cleaningLogs ve elevatorLogs artık seçili yıla (yearCleaningLogs, yearElevatorLogs) göre filtrelenir. Yeni yıla girildiğinde eski yılın temizlik ve asansör kayıtları görünmez; yıl seçiciden eski yıla geçerek görebilirsiniz.
   * Ekstra Toplama Listesi: Eski yılın ekstra kalemleri (extraItems) yeni yılda listede ve özet toplamında kaybolur; silinmez, yalnızca ait olduğu yılda görünür.
 * Admin Girişinde Güncel Yıl & Yıl Geçişi: handleAdminLogin (ve handleResidentLogin) çalışınca selectedYear otomatik olarak içinde bulunulan yıla (new Date().getFullYear()) ayarlanır. Üst bardaki yıl seçiciden istediğiniz zaman diğer yıllara geçebilirsiniz.
 * Önceki Yıldan Devir: Mevcut Devir / Kasa Bakiyesi ve tek tuşla {selectedYear} Kasasını {nextYear}'e Devret butonu aynen korundu.
 * Sürüm Etiketi (v1.0.0): Ana sayfa üst başlığındaki Yönetim ve Bilgilendirme Paneli yazısının yanına v1.0.0 etiketi eklendi.
import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { 
  Building2, Users, Wallet, Wrench, Shield, Key, Plus, Trash2, 
  CheckCircle2, AlertCircle, Phone, ArrowUpRight, 
  Sparkles, RefreshCw, LogOut, FileText, Layers, DollarSign, Image as ImageIcon, X, Edit3, Eye, Activity, Bell, Printer, MessageSquarePlus, Lock, Download, Upload, ExternalLink, ArrowRight
} from 'lucide-react';

const firebaseConfig = {
  apiKey: "AIzaSyCyjXcizCsT3hQDR2oCDGxbr6f1kA_0Mrc",
  authDomain: "cagtrio-cblok.firebaseapp.com",
  projectId: "cagtrio-cblok",
  storageBucket: "cagtrio-cblok.firebasestorage.app",
  messagingSenderId: "777852610089",
  appId: "1:777852610089:web:98650211b4515aaffc5e38",
  measurementId: "G-JR23LEXGRX"
};

let db = null;
let isFirebaseConnected = false;
try {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  isFirebaseConnected = true;
} catch (e) {
  console.warn("Firebase bağlantı hatası:", e);
}

const CURRENT_YEAR_FALLBACK = new Date().getFullYear();

const DEFAULT_SAMPLE_DATA = {
  adminPassword: "admin",
  defaultMonthlyFee: 500,
  managerApartmentNo: "",
  managerHistory: [],
  showResidentTotals: true,
  apartments: [
    { id: 1, no: "1", owner: "Ahmet Yılmaz", phone: "1234", monthlyFee: 500, passwordChanged: false },
    { id: 2, no: "2", owner: "Ayşe Demir", phone: "5678", monthlyFee: 500, passwordChanged: false },
    { id: 3, no: "3", owner: "Mehmet Kaya", phone: "9012", monthlyFee: 500, passwordChanged: false },
    { id: 4, no: "4", owner: "Fatma Şahin", phone: "3456", monthlyFee: 500, passwordChanged: false },
  ],
  previousYearBalance: 1250,
  previousYearBalances: { [CURRENT_YEAR_FALLBACK]: 1250 },
  payments: {},
  extraItems: [
    { id: 101, title: "Güvenlik Kamera Sistemi Kurulumu", amountPerApt: 1500, date: "2026-02-01" }
  ],
  extraPayments: {},
  expenses: [
    { id: 1, title: "Ocak Ayı Elektrik Faturası", amount: 450, date: "2026-01-15", category: "Elektrik", receiptImage: "", receiptUrl: "" }
  ],
  cleaningLogs: [],
  elevatorLogs: [],
  loginLogs: [],
  announcement: "Apartman sakinlerimizin dikkatine: Yıllık genel kurul toplantımız önümüzdeki hafta sonu yapılacaktır.",
  requests: []
};

const EMPTY_DATA = {
  adminPassword: "admin",
  defaultMonthlyFee: 500,
  managerApartmentNo: "",
  managerHistory: [],
  showResidentTotals: true,
  apartments: [],
  previousYearBalance: 0,
  previousYearBalances: {},
  payments: {},
  extraItems: [],
  extraPayments: {},
  expenses: [],
  cleaningLogs: [],
  elevatorLogs: [],
  loginLogs: [],
  announcement: "",
  requests: []
};

const MONTHS = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", 
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
];

const EXPENSE_CATEGORIES = [
  { value: "Genel", label: "Genel Gider" },
  { value: "Elektrik", label: "Elektrik" },
  { value: "Su", label: "Su" },
  { value: "Temizlik", label: "Temizlik" },
  { value: "Asansör", label: "Asansör" },
  { value: "Demirbaş", label: "Demirbaş" },
  { value: "Banka İşlemleri(EFT)", label: "Banka İşlemleri(EFT)" }
];

const round2 = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
};

const formatMoney = (val) => {
  const rounded = round2(val);
  const hasDecimals = Math.abs(rounded % 1) > 0;
  return rounded.toLocaleString('tr-TR', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2
  });
};

const isFourDigitNumber = (val) => /^\d{4}$/.test(String(val || "").trim());

const getYearFromDateStr = (dateStr, fallbackYear = new Date().getFullYear()) => {
  const match = String(dateStr || "").match(/^(\d{4})/);
  return match ? Number(match[1]) : Number(fallbackYear);
};

const normalizeSafeUrl = (rawUrl) => {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
};

const normalizePreviousYearBalances = (raw) => {
  const currentYear = new Date().getFullYear();
  const map = {};
  if (raw?.previousYearBalances && typeof raw.previousYearBalances === "object") {
    Object.entries(raw.previousYearBalances).forEach(([yr, val]) => {
      if (/^\d{4}$/.test(String(yr)) && Number.isFinite(Number(val))) {
        map[String(yr)] = round2(val);
      }
    });
  }
  if (Object.keys(map).length === 0 && raw?.previousYearBalance !== undefined) {
    map[String(currentYear)] = round2(raw.previousYearBalance);
  }
  return map;
};

const normalizeData = (raw) => {
  const previousYearBalances = normalizePreviousYearBalances(raw);
  const currentYearKey = String(new Date().getFullYear());
  const legacyPreviousBalance =
    previousYearBalances[currentYearKey] !== undefined
      ? previousYearBalances[currentYearKey]
      : round2(raw?.previousYearBalance ?? 0);

  return {
    ...EMPTY_DATA,
    ...(raw || {}),
    adminPassword: raw?.adminPassword || "admin",
    defaultMonthlyFee: raw?.defaultMonthlyFee !== undefined ? round2(raw.defaultMonthlyFee) : 500,
    managerApartmentNo: raw?.managerApartmentNo || "",
    managerHistory: Array.isArray(raw?.managerHistory) ? raw.managerHistory : [],
    showResidentTotals: raw?.showResidentTotals !== undefined ? Boolean(raw.showResidentTotals) : true,
    apartments: Array.isArray(raw?.apartments)
      ? raw.apartments.map(a => ({
          ...a,
          no: String(a.no || "").trim(),
          owner: String(a.owner || "").trim(),
          phone: String(a.phone || "").trim(),
          monthlyFee: a.monthlyFee !== undefined ? round2(a.monthlyFee) : 500,
          passwordChanged: Boolean(a.passwordChanged)
        }))
      : [],
    previousYearBalance: legacyPreviousBalance,
    previousYearBalances,
    payments: (() => {
      const oldPayments = raw?.payments || {};
      const migrated = { ...oldPayments };
      Object.entries(oldPayments).forEach(([key, value]) => {
        if (!/^\d{4}_/.test(key) && /^.+_\d{1,2}$/.test(key)) migrated[`${new Date().getFullYear()}_${key}`] = value;
      });
      return migrated;
    })(),
    extraItems: Array.isArray(raw?.extraItems)
      ? raw.extraItems.map(item => ({ ...item, amountPerApt: round2(item.amountPerApt) }))
      : [],
    extraPayments: raw?.extraPayments || {},
    expenses: Array.isArray(raw?.expenses)
      ? raw.expenses.map(e => ({
          ...e,
          amount: round2(e.amount),
          receiptImage: e.receiptImage || "",
          receiptUrl: normalizeSafeUrl(e.receiptUrl || "")
        }))
      : [],
    cleaningLogs: Array.isArray(raw?.cleaningLogs) ? raw.cleaningLogs : [],
    elevatorLogs: Array.isArray(raw?.elevatorLogs) ? raw.elevatorLogs : [],
    loginLogs: Array.isArray(raw?.loginLogs) ? raw.loginLogs : [],
    announcement: raw?.announcement !== undefined ? raw.announcement : "",
    requests: Array.isArray(raw?.requests) ? raw.requests : []
  };
};

const validateBeforeSave = (candidate) => {
  if (!candidate || typeof candidate !== "object") {
    throw new Error("Kayıt verisi doğrulanamadı.");
  }
  if (!String(candidate.adminPassword || "").trim()) {
    throw new Error("Yönetici parolası boş olamaz.");
  }
  if (!Array.isArray(candidate.apartments)) {
    throw new Error("Daire listesi doğrulanamadı.");
  }
  if (!Array.isArray(candidate.expenses)) {
    throw new Error("Harcama listesi doğrulanamadı.");
  }
  if (!Number.isFinite(Number(candidate.defaultMonthlyFee)) || Number(candidate.defaultMonthlyFee) < 0) {
    throw new Error("Varsayılan aylık aidat tutarı geçersiz.");
  }

  const seenAptNos = new Set();
  for (const apt of candidate.apartments) {
    const no = String(apt?.no || "").trim();
    const owner = String(apt?.owner || "").trim();
    const phone = String(apt?.phone || "").trim();
    if (!no || !owner) {
      throw new Error("Tüm dairelerin numarası ve sahibi dolu olmalıdır.");
    }
    if (seenAptNos.has(no)) {
      throw new Error(`Daire ${no} birden fazla kez tanımlanamaz.`);
    }
    seenAptNos.add(no);
    if (!isFourDigitNumber(phone)) {
      throw new Error(`Daire ${no} için parola 4 basamaklı bir sayı olmalıdır.`);
    }
    if (!Number.isFinite(Number(apt.monthlyFee)) || Number(apt.monthlyFee) < 0) {
      throw new Error(`Daire ${no} için aylık aidat tutarı geçersiz.`);
    }
  }

  for (const exp of candidate.expenses) {
    if (!String(exp?.title || "").trim()) {
      throw new Error("Açıklaması boş olan harcama kaydı tespit edildi.");
    }
    if (!Number.isFinite(Number(exp?.amount)) || Number(exp.amount) <= 0) {
      throw new Error("Tutarı geçersiz olan harcama kaydı tespit edildi.");
    }
  }

  for (const item of candidate.extraItems) {
    if (!String(item?.title || "").trim()) {
      throw new Error("Başlığı boş olan ekstra/demirbaş kaydı tespit edildi.");
    }
    if (!Number.isFinite(Number(item?.amountPerApt)) || Number(item.amountPerApt) <= 0) {
      throw new Error("Tutarı geçersiz olan ekstra/demirbaş kaydı tespit edildi.");
    }
  }
};

const compressImageToBase64 = (file, maxWidth = 900, quality = 0.65) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Dosya okunamadı."));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Görsel işlenemedi."));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", quality);
        resolve(compressed);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

export default function App() {
  const currentYear = new Date().getFullYear();
  const [data, setData] = useState(DEFAULT_SAMPLE_DATA);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [syncLockReason, setSyncLockReason] = useState("");

  const [selectedAptNo, setSelectedAptNo] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [adminPassInput, setAdminPassInput] = useState("");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [managerAptInput, setManagerAptInput] = useState("");
  const [managerEffectiveDate, setManagerEffectiveDate] = useState(`${currentYear}-${String(new Date().getMonth() + 1).padStart(2, "0")}-01`);

  const [newAptNo, setNewAptNo] = useState("");
  const [newOwner, setNewOwner] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newFee, setNewFee] = useState("");

  const [editingApt, setEditingApt] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);
  const [savingEditedExpense, setSavingEditedExpense] = useState(false);

  const [extraTitle, setExtraTitle] = useState("");
  const [extraAmount, setExtraAmount] = useState("");
  const [extraDate, setExtraDate] = useState(new Date().toISOString().split('T')[0]);

  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expDate, setExpDate] = useState(new Date().toISOString().split('T')[0]);
  const [expCat, setExpCat] = useState("Genel");
  const [expReceipt, setExpReceipt] = useState("");
  const [expReceiptUrl, setExpReceiptUrl] = useState("");
  const [savingExpense, setSavingExpense] = useState(false);

  const [viewingImage, setViewingImage] = useState(null);
  const [showAllExpensesModal, setShowAllExpensesModal] = useState(false);

  const [cleaningDate, setCleaningDate] = useState(new Date().toISOString().split('T')[0]);
  const [cleaningPerson, setCleaningPerson] = useState("");
  const [cleaningNote, setCleaningNote] = useState("");

  const [elevatorDate, setElevatorDate] = useState(new Date().toISOString().split('T')[0]);
  const [elevatorCompany, setElevatorCompany] = useState("");
  const [elevatorNote, setElevatorNote] = useState("");

  const [newAdminPass, setNewAdminPass] = useState("");
  const [defaultFeeInput, setDefaultFeeInput] = useState("");
  const [previousYearBalanceInput, setPreviousYearBalanceInput] = useState(String(DEFAULT_SAMPLE_DATA.previousYearBalance));
  const [residentNewPassword, setResidentNewPassword] = useState("");

  const [announcementInput, setAnnouncementInput] = useState("");
  const [newRequestText, setNewRequestText] = useState("");
  const [newRequestCat, setNewRequestCat] = useState("Arıza");

  const [backupBusy, setBackupBusy] = useState(false);
  const backupFileInputRef = useRef(null);
  const dataRef = useRef(DEFAULT_SAMPLE_DATA);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    const yearBalances = data.previousYearBalances || {};
    const val = yearBalances[String(selectedYear)] !== undefined
      ? yearBalances[String(selectedYear)]
      : 0;
    setPreviousYearBalanceInput(String(val));
  }, [selectedYear, data.previousYearBalances]);

  useEffect(() => {
    const applyLoadedData = (loaded) => {
      const yr = new Date().getFullYear();
      setData(loaded);
      dataRef.current = loaded;
      setDefaultFeeInput(String(loaded.defaultMonthlyFee));
      const initialYearVal = loaded.previousYearBalances?.[String(yr)] ?? 0;
      setPreviousYearBalanceInput(String(initialYearVal));
      setManagerAptInput(loaded.managerApartmentNo || "");
      setAnnouncementInput(loaded.announcement || "");
    };

    const loadFromLocalOrFallback = () => {
      const saved = localStorage.getItem("cagtrio_c_blok_v2");
      if (saved) {
        try {
          applyLoadedData(normalizeData(JSON.parse(saved)));
          return;
        } catch (e) {
          console.warn("Yerel kayıt okunamadı:", e);
        }
      }
      applyLoadedData(DEFAULT_SAMPLE_DATA);
    };

    if (!db || !isFirebaseConnected) {
      loadFromLocalOrFallback();
      setSyncLockReason("Firebase bağlantısı kurulamadı. Mevcut verilerin üzerine yazılmasını önlemek için kayıt işlemleri durduruldu.");
      setLoading(false);
      return;
    }

    const docRef = doc(db, "cagtrio", "c_blok_data");
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const normalized = normalizeData(docSnap.data());
        applyLoadedData(normalized);
        setSyncLockReason("");
        try {
          localStorage.setItem("cagtrio_c_blok_v2", JSON.stringify(normalized));
        } catch (e) {}
      } else {
        loadFromLocalOrFallback();
        setSyncLockReason("Firestore'da cagtrio/c_blok_data belgesi bulunamadı. Otomatik örnek veri yazımı kapatıldı ve kayıt işlemleri durduruldu. Yedeğiniz varsa 'Yedek Yükle' ile geri yükleyebilirsiniz.");
      }
      setLoading(false);
    }, (error) => {
      console.error("Firestore dinleme hatası:", error);
      loadFromLocalOrFallback();
      setSyncLockReason("Firebase verisi okunamadı (bağlantı veya yetki hatası). Verilerin üzerine yazılmasını önlemek için kayıt işlemleri durduruldu.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const saveData = async (newData, { bypassSyncLock = false } = {}) => {
    if (!bypassSyncLock && syncLockReason) {
      throw new Error(syncLockReason);
    }
    if (!db || !isFirebaseConnected) {
      throw new Error("Firebase bağlantısı aktif değil. Kayıt işlemi durduruldu.");
    }

    const normalized = normalizeData(newData);
    validateBeforeSave(normalized);

    const jsonSize = new Blob([JSON.stringify(normalized)]).size;
    if (jsonSize > 950000) {
      throw new Error("Veri boyutu 1 MB sınırına yaklaştı. Fiş görsellerini küçültün veya Google Drive linki kullanın.");
    }

    await setDoc(doc(db, "cagtrio", "c_blok_data"), normalized);

    setData(normalized);
    dataRef.current = normalized;
    if (bypassSyncLock) {
      setSyncLockReason("");
    }
    try {
      localStorage.setItem("cagtrio_c_blok_v2", JSON.stringify(normalized));
    } catch (e) {}
  };

  const commitData = async (nextData, okMessage, failMessage = "Değişiklik Firebase'e kaydedilemedi.") => {
    try {
      await saveData(nextData);
      if (okMessage) showNotification(okMessage);
      return true;
    } catch (err) {
      console.error("Kayıt hatası:", err);
      showNotification(err?.message || failMessage, true);
      return false;
    }
  };

  const showNotification = (msg, isError = false) => {
    if (isError) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(""), 6000);
    } else {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(""), 4000);
    }
  };

  const renderReceiptAction = (exp) => {
    const safeUrl = normalizeSafeUrl(exp?.receiptUrl);
    if (safeUrl) {
      return (
        <a
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded text-xs font-semibold inline-flex items-center gap-1"
        >
          <ExternalLink className="w-3.5 h-3.5" /> Fişi Aç
        </a>
      );
    }
    if (exp?.receiptImage) {
      return (
        <button
          type="button"
          onClick={() => setViewingImage(exp.receiptImage)}
          className="bg-blue-50 hover:bg-blue-100 text-blue-600 px-2.5 py-1 rounded text-xs font-semibold inline-flex items-center gap-1"
        >
          <ImageIcon className="w-3.5 h-3.5" /> Gör
        </button>
      );
    }
    return <span className="text-slate-300">-</span>;
  };

  const handleAddExpense = async () => {
    const trimmedTitle = expTitle.trim();
    const numericAmount = Number(expAmount);

    if (!trimmedTitle) {
      return showNotification("Lütfen harcama açıklaması girin.", true);
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return showNotification("Lütfen geçerli ve 0'dan büyük bir tutar girin.", true);
    }

    const cleanedUrl = normalizeSafeUrl(expReceiptUrl);
    if (expReceiptUrl.trim() && !cleanedUrl) {
      return showNotification("Lütfen geçerli bir fiş linki (örneğin https://drive.google.com/...) girin.", true);
    }

    setSavingExpense(true);
    try {
      const newExpense = {
        id: Date.now(),
        title: trimmedTitle,
        amount: round2(numericAmount),
        date: expDate || `${selectedYear}-01-01`,
        category: expCat || "Genel",
        receiptImage: cleanedUrl ? "" : (expReceipt || ""),
        receiptUrl: cleanedUrl
      };

      const currentExpenses = Array.isArray(dataRef.current?.expenses) ? dataRef.current.expenses : [];
      const updatedData = {
        ...dataRef.current,
        expenses: [newExpense, ...currentExpenses]
      };

      await saveData(updatedData);
      setExpTitle("");
      setExpAmount("");
      setExpReceipt("");
      setExpReceiptUrl("");
      showNotification("Harcama kalemi kalıcı olarak kaydedildi.");
    } catch (err) {
      console.error("Harcama kayıt hatası:", err);
      showNotification(err?.message || "Harcama Firebase'e kaydedilemedi.", true);
    } finally {
      setSavingExpense(false);
    }
  };

  const handleSaveEditedExpense = async () => {
    if (!editingExpense) return;
    const trimmedTitle = String(editingExpense.title || "").trim();
    const numericAmount = Number(editingExpense.amount);

    if (!trimmedTitle) {
      return showNotification("Lütfen harcama açıklaması girin.", true);
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return showNotification("Lütfen geçerli ve 0'dan büyük bir tutar girin.", true);
    }

    const rawUrl = String(editingExpense.receiptUrl || "").trim();
    const cleanedUrl = normalizeSafeUrl(rawUrl);
    if (rawUrl && !cleanedUrl) {
      return showNotification("Lütfen geçerli bir fiş linki girin.", true);
    }

    setSavingEditedExpense(true);
    try {
      const updatedExpense = {
        ...editingExpense,
        title: trimmedTitle,
        amount: round2(numericAmount),
        date: editingExpense.date || `${selectedYear}-01-01`,
        category: editingExpense.category || "Genel",
        receiptUrl: cleanedUrl,
        receiptImage: cleanedUrl ? "" : (editingExpense.receiptImage || "")
      };

      const currentExpenses = Array.isArray(dataRef.current?.expenses) ? dataRef.current.expenses : [];
      const updatedData = {
        ...dataRef.current,
        expenses: currentExpenses.map(item => item.id === updatedExpense.id ? updatedExpense : item)
      };

      await saveData(updatedData);
      setEditingExpense(null);
      showNotification("Harcama kalemi güncellendi.");
    } catch (err) {
      console.error("Harcama güncelleme hatası:", err);
      showNotification(err?.message || "Harcama güncellenirken hata oluştu.", true);
    } finally {
      setSavingEditedExpense(false);
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      const currentExpenses = Array.isArray(dataRef.current?.expenses) ? dataRef.current.expenses : [];
      const updatedData = {
        ...dataRef.current,
        expenses: currentExpenses.filter(e => e.id !== expenseId)
      };
      await saveData(updatedData);
      showNotification("Harcama kalemi silindi.");
    } catch (err) {
      console.error("Harcama silme hatası:", err);
      showNotification(err?.message || "Harcama silinirken hata oluştu.", true);
    }
  };

  const handleToggleResidentTotals = async () => {
    const nextValue = !dataRef.current.showResidentTotals;
    try {
      await saveData({ ...dataRef.current, showResidentTotals: nextValue });
      showNotification(
        nextValue
          ? "Sakin ekranında toplam harcanan ve kasa bilgileri açıldı."
          : "Sakin ekranında toplam harcanan ve kasa bilgileri gizlendi."
      );
    } catch (err) {
      showNotification(err?.message || "Ayar kaydedilemedi.", true);
    }
  };

  const handleExportBackup = () => {
    setBackupBusy(true);
    try {
      const backupPayload = {
        exportedAt: new Date().toISOString(),
        project: "cagtrio-cblok",
        data: dataRef.current
      };
      const jsonStr = JSON.stringify(backupPayload, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cagtrio-cblok-yedek-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotification(`Yedek indirildi: cagtrio-cblok-yedek-${dateStr}.json`);
    } catch (err) {
      console.error(err);
      showNotification("Yedek alma sırasında hata oluştu.", true);
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportBackup = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const confirmed = window.confirm(
      "Seçilen yedek dosyasındaki kayıtlar mevcut verilerin üzerine yazılacak. Devam etmek istiyor musunuz?"
    );
    if (!confirmed) {
      event.target.value = "";
      return;
    }

    setBackupBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawBackup = parsed?.data || parsed;
      if (!rawBackup || !Array.isArray(rawBackup.apartments) || rawBackup.apartments.length === 0) {
        throw new Error("Geçersiz veya boş yedek formatı");
      }

      const normalized = normalizeData(rawBackup);
      await saveData(normalized, { bypassSyncLock: true });
      setDefaultFeeInput(String(normalized.defaultMonthlyFee));
      const yrVal = normalized.previousYearBalances?.[String(selectedYear)] ?? 0;
      setPreviousYearBalanceInput(String(yrVal));
      setManagerAptInput(normalized.managerApartmentNo || "");
      setAnnouncementInput(normalized.announcement || "");
      showNotification("Yedek başarıyla geri yüklendi ve Firebase'e kaydedildi.");
    } catch (err) {
      console.error(err);
      showNotification(err?.message || "Yedek dosyası okunamadı veya geçersiz.", true);
    } finally {
      setBackupBusy(false);
      event.target.value = "";
    }
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (adminPassInput === data.adminPassword) {
      setSelectedYear(new Date().getFullYear());
      setSession({ type: 'admin' });
      setAdminPassInput("");
      showNotification("Yönetici paneline giriş yapıldı.");
    } else {
      showNotification("Hatalı yönetici parolası!", true);
    }
  };

  const handleResidentLogin = async (e) => {
    e.preventDefault();
    const apt = data.apartments.find(a => a.no === selectedAptNo);
    if (!apt) {
      showNotification("Lütfen bir daire seçin.", true);
      return;
    }
    if (apt.phone === loginPassword.trim()) {
      setSelectedYear(new Date().getFullYear());
      setSession({ type: 'resident', aptNo: apt.no });
      setLoginPassword("");

      if (!syncLockReason && db && isFirebaseConnected) {
        const now = new Date();
        const timestamp = now.toLocaleString('tr-TR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        const newLog = {
          id: Date.now(),
          aptNo: apt.no,
          owner: apt.owner,
          timestamp
        };
        const updatedLogs = [newLog, ...(data.loginLogs || [])].slice(0, 500);
        await commitData({ ...data, loginLogs: updatedLogs }, `Daire ${apt.no} sayfasına hoş geldiniz.`);
      } else {
        showNotification(`Daire ${apt.no} sayfasına hoş geldiniz.`);
      }
    } else {
      showNotification("Parola hatalı!", true);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressedBase64 = await compressImageToBase64(file, 900, 0.65);
      if (compressedBase64.length > 550000) {
        return showNotification("Fiş görseli sıkıştırıldıktan sonra bile çok büyük. Google Drive linki kullanmanız önerilir.", true);
      }
      setExpReceipt(compressedBase64);
      setExpReceiptUrl("");
      showNotification("Fiş görseli optimize edilerek eklendi.");
    } catch (err) {
      console.error(err);
      showNotification("Fiş görseli yüklenemedi.", true);
    } finally {
      e.target.value = "";
    }
  };

  const handleEditExpenseImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editingExpense) return;
    try {
      const compressedBase64 = await compressImageToBase64(file, 900, 0.65);
      if (compressedBase64.length > 550000) {
        return showNotification("Fiş görseli sıkıştırıldıktan sonra bile çok büyük. Google Drive linki kullanmanız önerilir.", true);
      }
      setEditingExpense({ ...editingExpense, receiptImage: compressedBase64, receiptUrl: "" });
      showNotification("Fiş görseli güncellendi.");
    } catch (err) {
      console.error(err);
      showNotification("Fiş görseli yüklenemedi.", true);
    } finally {
      e.target.value = "";
    }
  };

  const getPaymentKey = (year, aptNo, monthIndex) => `${year}_${aptNo}_${monthIndex}`;

  const isManagerForMonth = (aptNo, year, monthIndex) => {
    const monthDate = `${year}-${String(monthIndex + 1).padStart(2, "0")}-01`;
    const history = data.managerHistory || [];
    if (history.length > 0) {
      return history.some(item =>
        String(item.apartmentNo) === String(aptNo) &&
        item.startDate <= monthDate &&
        (!item.endDate || item.endDate >= monthDate)
      );
    }
    return Number(year) === currentYear && String(data.managerApartmentNo || "") === String(aptNo);
  };

  const defaultFee = round2(data.defaultMonthlyFee || 500);

  const totalIncomeFromFees = round2(data.apartments.reduce((acc, apt) => {
    let count = 0;
    MONTHS.forEach((_, idx) => {
      if (!isManagerForMonth(apt.no, selectedYear, idx) && data.payments[getPaymentKey(selectedYear, apt.no, idx)]) count++;
    });
    const fee = apt.monthlyFee !== undefined ? round2(apt.monthlyFee) : defaultFee;
    return acc + round2(count * fee);
  }, 0));

  const yearExtraItems = (data.extraItems || []).filter(
    item => getYearFromDateStr(item.date, selectedYear) === Number(selectedYear)
  );

  const totalIncomeFromExtras = round2(yearExtraItems.reduce((acc, item) => {
    let paidCount = 0;
    data.apartments.forEach(apt => {
      if (data.extraPayments?.[`${item.id}_${apt.no}`]) paidCount++;
    });
    return acc + round2(paidCount * round2(item.amountPerApt || 0));
  }, 0));

  const previousBalance = round2(
    data.previousYearBalances?.[String(selectedYear)] !== undefined
      ? data.previousYearBalances[String(selectedYear)]
      : 0
  );

  const yearExpenses = data.expenses.filter(
    exp => getYearFromDateStr(exp.date, selectedYear) === Number(selectedYear)
  );

  const yearCleaningLogs = (data.cleaningLogs || []).filter(
    log => getYearFromDateStr(log.date, selectedYear) === Number(selectedYear)
  );

  const yearElevatorLogs = (data.elevatorLogs || []).filter(
    log => getYearFromDateStr(log.date, selectedYear) === Number(selectedYear)
  );

  const totalBalance = round2(previousBalance + totalIncomeFromFees + totalIncomeFromExtras);
  const totalExpenses = round2(yearExpenses.reduce((acc, exp) => acc + round2(exp.amount || 0), 0));
  const netBalance = round2(totalBalance - totalExpenses);

  const nextYear = Number(selectedYear) + 1;

  const handleSaveYearCarryover = async () => {
    if (String(previousYearBalanceInput).trim() === "") {
      return showNotification("Lütfen devir tutarı girin.", true);
    }
    const amount = round2(previousYearBalanceInput);
    if (!Number.isFinite(amount)) {
      return showNotification("Geçerli bir devir tutarı girin.", true);
    }
    const nextBalances = {
      ...(data.previousYearBalances || {}),
      [String(selectedYear)]: amount
    };
    await commitData(
      {
        ...data,
        previousYearBalances: nextBalances,
        previousYearBalance: Number(selectedYear) === currentYear ? amount : data.previousYearBalance
      },
      `${selectedYear} yılı devir / kasa bakiyesi ${formatMoney(amount)} ₺ olarak kaydedildi.`
    );
  };

  const handleTransferNetToNextYear = async () => {
    const confirmed = window.confirm(
      `${selectedYear} yılının net kasası (${formatMoney(netBalance)} ₺), ${nextYear} yılı devir bakiyesi olarak yazılsın mı?`
    );
    if (!confirmed) return;

    const nextBalances = {
      ...(data.previousYearBalances || {}),
      [String(nextYear)]: netBalance
    };
    const ok = await commitData(
      {
        ...data,
        previousYearBalances: nextBalances,
        previousYearBalance: nextYear === currentYear ? netBalance : data.previousYearBalance
      },
      `${formatMoney(netBalance)} ₺ tutar ${nextYear} yılı devrine aktarıldı.`
    );
    if (ok) {
      setSelectedYear(nextYear);
      setPreviousYearBalanceInput(String(netBalance));
    }
  };

  const loginStatsByApt = data.apartments.map(apt => {
    const logs = (data.loginLogs || []).filter(l => String(l.aptNo) === String(apt.no));
    return {
      aptNo: apt.no,
      owner: apt.owner,
      count: logs.length,
      lastVisit: logs.length > 0 ? logs[0].timestamp : "Henüz giriş yok"
    };
  });

  const expensesByCategory = yearExpenses.reduce((acc, exp) => {
    const cat = exp.category || "Genel";
    acc[cat] = round2((acc[cat] || 0) + round2(exp.amount || 0));
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white">
        <RefreshCw className="w-10 h-10 animate-spin text-emerald-400 mb-4" />
        <p className="text-lg font-medium">Yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col font-sans">
      {viewingImage && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 relative shadow-2xl flex flex-col items-center">
            <button onClick={() => setViewingImage(null)} className="absolute top-4 right-4 bg-slate-100 p-2 rounded-full">
              <X className="w-5 h-5 text-slate-700" />
            </button>
            <h3 className="text-base font-bold text-slate-900 mb-3">Fiş / Belge Görseli</h3>
            <div className="max-h-[70vh] overflow-auto w-full flex justify-center bg-slate-50 p-2 rounded-xl border">
              <img src={viewingImage} alt="Fiş Görseli" className="max-w-full h-auto object-contain rounded-lg" />
            </div>
            <button onClick={() => setViewingImage(null)} className="mt-4 bg-slate-900 text-white px-6 py-2 rounded-xl text-sm font-semibold">Kapat</button>
          </div>
        </div>
      )}

      {showAllExpensesModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 relative shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex justify-between items-center mb-4 pb-3 border-b">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" /> {selectedYear} Yılı Harcamaları ve Fiş Arşivi
              </h3>
              <button onClick={() => setShowAllExpensesModal(false)} className="bg-slate-100 p-2 rounded-full hover:bg-slate-200">
                <X className="w-5 h-5 text-slate-700" />
              </button>
            </div>
            <div className="overflow-auto flex-1 w-full">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b bg-slate-50 sticky top-0">
                    <th className="p-3">Tarih</th>
                    <th className="p-3">Açıklama</th>
                    <th className="p-3 text-center">Fiş</th>
                    <th className="p-3 text-right">Tutar</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {yearExpenses.map(exp => (
                    <tr key={exp.id}>
                      <td className="p-3 font-mono text-xs">{exp.date}</td>
                      <td className="p-3 font-medium">{exp.title}</td>
                      <td className="p-3 text-center">{renderReceiptAction(exp)}</td>
                      <td className="p-3 text-right font-bold text-rose-600">-{formatMoney(exp.amount)} ₺</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 pt-3 border-t flex justify-end">
              <button onClick={() => setShowAllExpensesModal(false)} className="bg-slate-900 text-white px-6 py-2 rounded-xl text-sm font-semibold">Kapat</button>
            </div>
          </div>
        </div>
      )}

      {editingExpense && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900">Harcama Kalemini Düzenle</h3>
              <button type="button" onClick={() => setEditingExpense(null)} className="bg-slate-100 p-2 rounded-full hover:bg-slate-200">
                <X className="w-4 h-4 text-slate-700" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Açıklama</label>
                <input
                  type="text"
                  value={editingExpense.title}
                  onChange={(e) => setEditingExpense({ ...editingExpense, title: e.target.value })}
                  className="w-full px-4 py-2.5 border rounded-xl"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase mb-1">Tutar (₺)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingExpense.amount}
                    onChange={(e) => setEditingExpense({ ...editingExpense, amount: e.target.value })}
                    className="w-full px-4 py-2.5 border rounded-xl font-bold text-rose-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase mb-1">Tarih</label>
                  <input
                    type="date"
                    value={editingExpense.date}
                    onChange={(e) => setEditingExpense({ ...editingExpense, date: e.target.value })}
                    className="w-full px-4 py-2.5 border rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Kategori</label>
                <select
                  value={editingExpense.category || "Genel"}
                  onChange={(e) => setEditingExpense({ ...editingExpense, category: e.target.value })}
                  className="w-full px-4 py-2.5 border rounded-xl bg-white"
                >
                  {EXPENSE_CATEGORIES.map(cat => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Google Drive Fiş Linki</label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={editingExpense.receiptUrl || ""}
                  onChange={(e) => setEditingExpense({
                    ...editingExpense,
                    receiptUrl: e.target.value,
                    receiptImage: e.target.value.trim() ? "" : editingExpense.receiptImage
                  })}
                  className="w-full px-4 py-2.5 border rounded-xl text-sm"
                />
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">
                  {editingExpense.receiptUrl?.trim()
                    ? "Drive linki aktif"
                    : editingExpense.receiptImage
                      ? "Yüklü fiş görseli mevcut"
                      : "Fiş görseli yok"}
                </span>
                <div className="flex items-center gap-2">
                  <label className="px-3 py-1.5 bg-white border rounded-lg text-xs font-semibold cursor-pointer">
                    <span>Görsel Seç</span>
                    <input type="file" accept="image/*" onChange={handleEditExpenseImageUpload} className="hidden" />
                  </label>
                  {(editingExpense.receiptImage || editingExpense.receiptUrl) && (
                    <button
                      type="button"
                      onClick={() => setEditingExpense({ ...editingExpense, receiptImage: "", receiptUrl: "" })}
                      className="px-3 py-1.5 bg-rose-50 text-rose-600 rounded-lg text-xs font-semibold"
                    >
                      Temizle
                    </button>
                  )}
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  disabled={savingEditedExpense || Boolean(syncLockReason)}
                  onClick={handleSaveEditedExpense}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl"
                >
                  {savingEditedExpense ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingExpense(null)}
                  className="flex-1 bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl"
                >
                  İptal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editingApt && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Daire Bilgilerini Düzenle (No: {editingApt.no})</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Daire Sahibi</label>
                <input 
                  type="text" 
                  value={editingApt.owner} 
                  onChange={(e) => setEditingApt({ ...editingApt, owner: e.target.value })} 
                  className="w-full px-4 py-2.5 border rounded-xl" 
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Parola (4 Basamaklı Sayı)</label>
                <input 
                  type="text" 
                  inputMode="numeric"
                  maxLength="4" 
                  value={editingApt.phone} 
                  onChange={(e) => setEditingApt({ ...editingApt, phone: e.target.value.replace(/\D/g, '').slice(0, 4) })} 
                  className="w-full px-4 py-2.5 border rounded-xl font-mono" 
                />
                <p className="text-[11px] text-slate-500 mt-1">İlk giriş için telefonun son 4 hanesini girin (4 basamaklı sayı).</p>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Aylık Aidat (₺)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={editingApt.monthlyFee} 
                  onChange={(e) => setEditingApt({ ...editingApt, monthlyFee: round2(e.target.value) })} 
                  className="w-full px-4 py-2.5 border rounded-xl font-semibold text-emerald-600" 
                />
              </div>
              <div className="flex gap-3 mt-6">
                <button 
                  disabled={Boolean(syncLockReason)}
                  onClick={async () => {
                    if (!String(editingApt.owner || "").trim()) {
                      return showNotification("Daire sahibi adı boş olamaz.", true);
                    }
                    if (!isFourDigitNumber(editingApt.phone)) {
                      return showNotification("Parola 4 basamaklı bir sayı olmalıdır.", true);
                    }
                    const updated = data.apartments.map(a => a.id === editingApt.id ? { ...editingApt, owner: editingApt.owner.trim(), monthlyFee: round2(editingApt.monthlyFee) } : a);
                    const ok = await commitData({ ...data, apartments: updated }, "Daire bilgileri güncellendi.");
                    if (ok) setEditingApt(null);
                  }} 
                  className="flex-1 bg-emerald-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl"
                >
                  Kaydet
                </button>
                <button 
                  onClick={() => setEditingApt(null)} 
                  className="flex-1 bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl"
                >
                  İptal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <header className="bg-slate-900 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2.5 rounded-xl"><Building2 className="w-7 h-7 text-white" /></div>
            <div>
              <h1 className="text-xl font-bold">Çağ Trio Apartmanı C Blok</h1>
              <p className="text-xs text-slate-400">
                Yönetim ve Bilgilendirme Paneli <span className="ml-1.5 text-[10px] bg-slate-800 border border-slate-700 text-emerald-300 px-1.5 py-0.5 rounded font-mono">v1.0.0</span>
              </p>
            </div>
          </div>
          {session && (
            <div className="flex items-center gap-3 bg-slate-800 px-4 py-2 rounded-xl border border-slate-700">
              <span className="text-sm font-medium text-slate-300">{session.type === 'admin' ? '👑 Yönetici' : `🏠 Daire ${session.aptNo}`}</span>
              <button onClick={() => setSession(null)} className="bg-rose-600/20 text-rose-300 hover:bg-rose-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1">
                <LogOut className="w-3.5 h-3.5" /> Çıkış
              </button>
            </div>
          )}
        </div>
      </header>

      {syncLockReason && (
        <div className="max-w-7xl mx-auto w-full px-4 mt-4">
          <div className="bg-amber-50 border-2 border-amber-500 text-amber-950 p-4 rounded-2xl shadow-sm flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-sm text-amber-900">Veri Koruma Uyarısı — Kayıt İşlemleri Durduruldu</h3>
              <p className="text-xs mt-1 leading-relaxed">{syncLockReason}</p>
            </div>
          </div>
        </div>
      )}

      {(errorMsg || successMsg) && (
        <div className="max-w-7xl mx-auto w-full px-4 mt-4">
          {errorMsg && <div className="bg-rose-50 border-l-4 border-rose-500 text-rose-700 p-4 rounded-r font-medium">{errorMsg}</div>}
          {successMsg && <div className="bg-emerald-50 border-l-4 border-emerald-500 text-emerald-700 p-4 rounded-r font-medium">{successMsg}</div>}
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        {!session ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto mt-6">
            <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-xl border">
              <h2 className="text-xl font-bold mb-2">Apartman Sakini Girişi</h2>
              <form onSubmit={handleResidentLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase mb-1.5">Daire Seçin</label>
                  <select value={selectedAptNo} onChange={(e) => setSelectedAptNo(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl" required>
                    <option value="">Daire Seçiniz...</option>
                    {data.apartments.map(apt => <option key={apt.id} value={apt.no}>Daire {apt.no} - {apt.owner}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase mb-1.5">Parola</label>
                  <input 
                    type="password" 
                    inputMode="numeric"
                    maxLength="4" 
                    placeholder="••••" 
                    value={loginPassword} 
                    onChange={(e) => setLoginPassword(e.target.value.replace(/\D/g, '').slice(0, 4))} 
                    className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl font-mono" 
                    required 
                  />
                  <p className="text-[11px] text-slate-500 mt-1.5">İlk girişinizde telefon numaranızın son 4 hanesini girin.</p>
                </div>
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl">Giriş Yap</button>
              </form>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-xl border">
              <h2 className="text-xl font-bold mb-2">Yönetici Girişi</h2>
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase mb-1.5">Yönetici Parolası</label>
                  <input type="password" placeholder="admin" value={adminPassInput} onChange={(e) => setAdminPassInput(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl font-mono" required />
                </div>
                <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl mt-6">Yönetime Git</button>
              </form>
            </div>
          </div>
        ) : session.type === 'admin' ? (
          <div className="space-y-6">
            <div className="bg-white p-4 rounded-2xl shadow-sm border flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Yönetim Kontrolleri, Yıl Seçimi & Yedekleme</h2>
                <p className="text-xs text-slate-500">
                  Aktif mali yıl: <strong>{selectedYear}</strong> • Sakin kasa özeti, devir aktarımı ve JSON yedekleme.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="border rounded-xl px-3 py-2 bg-slate-50 text-xs font-bold"
                  aria-label="Mali Yıl"
                >
                  {Array.from({ length: 7 }, (_, i) => currentYear - 3 + i).map(year => (
                    <option key={year} value={year}>{year} Yılı</option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={Boolean(syncLockReason)}
                  onClick={handleTransferNetToNextYear}
                  className="bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ArrowRight className="w-4 h-4" /> {selectedYear} Kasasını {nextYear}'e Devret
                </button>
                <button
                  type="button"
                  disabled={Boolean(syncLockReason)}
                  onClick={handleToggleResidentTotals}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition disabled:opacity-50 ${
                    data.showResidentTotals
                      ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                      : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  Sakin Kasa Özeti: {data.showResidentTotals ? "Açık" : "Kapalı"}
                </button>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  disabled={backupBusy}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> {backupBusy ? "İşleniyor..." : "Yedek Al"}
                </button>
                <button
                  type="button"
                  onClick={() => backupFileInputRef.current?.click()}
                  disabled={backupBusy}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" /> Yedek Yükle
                </button>
                <input
                  ref={backupFileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl shadow-sm border">
              <button onClick={() => setActiveTab('dashboard')} className={`px-4 py-2.5 rounded-xl text-sm font-semibold ${activeTab === 'dashboard' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>Özet</button>
              <button onClick={() => setActiveTab('apartments')} className={`px-4 py-2.5 rounded-xl text-sm font-semibold ${activeTab === 'apartments' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>Daireler</button>
              <button onClick={() => setActiveTab('extras')} className={`px-4 py-2.5 rounded-xl text-sm font-semibold ${activeTab === 'extras' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>Ekstralar</button>
              <button onClick={() => setActiveTab('finances')} className={`px-4 py-2.5 rounded-xl text-sm font-semibold ${activeTab === 'finances' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>Harcamalar & Fişler</button>
              <button onClick={() => setActiveTab('maintenance')} className={`px-4 py-2.5 rounded-xl text-sm font-semibold ${activeTab === 'maintenance' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>Temizlik & Asansör</button>
              <button onClick={() => setActiveTab('requests')} className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-1.5 ${activeTab === 'requests' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>
                <Bell className="w-4 h-4" /> Arıza/Talepler ({(data.requests || []).filter(r => !r.resolved).length})
              </button>
              <button onClick={() => setActiveTab('visits')} className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-1.5 ${activeTab === 'visits' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>
                <Activity className="w-4 h-4" /> Ziyaretler ({(data.loginLogs || []).length})
              </button>
              <button onClick={() => setActiveTab('settings')} className={`px-4 py-2.5 rounded-xl text-sm font-semibold ${activeTab === 'settings' ? 'bg-emerald-600 text-white' : 'text-slate-600'}`}>Ayarlar</button>
            </div>

            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  <div className="bg-white p-5 rounded-2xl border"><p className="text-xs text-slate-400">{selectedYear} Devir</p><h3 className="text-xl font-bold">{formatMoney(previousBalance)} ₺</h3></div>
                  <div className="bg-white p-5 rounded-2xl border"><p className="text-xs text-slate-400">Aidatlar</p><h3 className="text-xl font-bold text-emerald-600">{formatMoney(totalIncomeFromFees)} ₺</h3></div>
                  <div className="bg-white p-5 rounded-2xl border"><p className="text-xs text-slate-400">Ekstralar</p><h3 className="text-xl font-bold text-indigo-600">{formatMoney(totalIncomeFromExtras)} ₺</h3></div>
                  <div className="bg-white p-5 rounded-2xl border"><p className="text-xs text-slate-400">Harcamalar</p><h3 className="text-xl font-bold text-rose-600">{formatMoney(totalExpenses)} ₺</h3></div>
                  <div className="bg-white p-5 rounded-2xl border"><p className="text-xs text-slate-400">Net Kasa</p><h3 className="text-xl font-bold">{formatMoney(netBalance)} ₺</h3></div>
                  <div onClick={() => setActiveTab('visits')} className="bg-blue-50/70 hover:bg-blue-100/70 transition cursor-pointer p-5 rounded-2xl border border-blue-200">
                    <p className="text-xs text-blue-600 font-semibold">Toplam Ziyaret</p>
                    <h3 className="text-xl font-bold text-blue-900">{(data.loginLogs || []).length} Kez</h3>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border">
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><Layers className="w-5 h-5 text-emerald-600" /> {selectedYear} Yılı Kategoriye Göre Harcama Dağılımı</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {Object.entries(expensesByCategory).map(([cat, amt]) => (
                      <div key={cat} className="p-4 rounded-xl border bg-slate-50">
                        <p className="text-xs text-slate-500 font-medium">{cat}</p>
                        <p className="text-lg font-bold text-rose-600 mt-1">{formatMoney(amt)} ₺</p>
                      </div>
                    ))}
                    {Object.keys(expensesByCategory).length === 0 && <p className="text-xs text-slate-400">{selectedYear} yılı için harcama bulunmuyor.</p>}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div>
                    <h3 className="text-lg font-bold">Raporlar & Yazdırma</h3>
                    <p className="text-xs text-slate-500">{selectedYear} yılı kasa özetini ve harcamaları yazdırılabilir formatta açın.</p>
                  </div>
                  <button onClick={() => window.print()} className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow">
                    <Printer className="w-4 h-4" /> Rapor Al / Yazdır
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'requests' && (
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h3 className="text-lg font-bold">Sakinlerden Gelen Arıza ve Öneri Talepleri</h3>
                      <p className="text-xs text-slate-500">Daire sakinlerinin bildirdiği arıza veya önerileri buradan takip edebilirsiniz.</p>
                    </div>
                  </div>
                  {(data.requests || []).length === 0 ? (
                    <p className="text-sm text-slate-500">Henüz bildirilmiş bir arıza veya talep yok.</p>
                  ) : (
                    <div className="space-y-3">
                      {(data.requests || []).map(req => (
                        <div key={req.id} className={`p-4 rounded-xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 ${req.resolved ? 'bg-emerald-50/50 border-emerald-200' : 'bg-slate-50'}`}>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-bold text-sm">Daire {req.aptNo} ({req.owner})</span>
                              <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${req.category === 'Arıza' ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'}`}>{req.category}</span>
                              <span className="text-[11px] text-slate-400 font-mono">{req.date}</span>
                            </div>
                            <p className="text-sm text-slate-700">{req.text}</p>
                          </div>
                          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                            <button
                              disabled={Boolean(syncLockReason)}
                              onClick={() => {
                                const updated = data.requests.map(r => r.id === req.id ? { ...r, resolved: !r.resolved } : r);
                                commitData({ ...data, requests: updated }, "Talep durumu güncellendi.");
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-50 ${req.resolved ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-800 hover:bg-amber-200'}`}
                            >
                              {req.resolved ? 'Çözüldü ✓' : 'Çözüldü Olarak İşaretle'}
                            </button>
                            <button
                              disabled={Boolean(syncLockReason)}
                              onClick={() => {
                                if (!window.confirm("Bu talep silinsin mi?")) return;
                                commitData({ ...data, requests: data.requests.filter(r => r.id !== req.id) }, "Talep silindi.");
                              }}
                              className="text-rose-500 p-1.5 hover:bg-rose-50 rounded-lg disabled:opacity-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'visits' && (
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border">
                  <div className="flex flex-wrap justify-between items-center gap-4 mb-4">
                    <div>
                      <h3 className="text-lg font-bold">Daire Bazlı Giriş İstatistikleri</h3>
                      <p className="text-xs text-slate-500">Her dairenin sisteme toplam kaç defa giriş yaptığını ve son ziyaret tarihini gösterir.</p>
                    </div>
                    {(data.loginLogs || []).length > 0 && (
                      <button
                        disabled={Boolean(syncLockReason)}
                        onClick={() => {
                          if (!window.confirm("Tüm ziyaret geçmişi kayıtları silinsin mi?")) return;
                          commitData({ ...data, loginLogs: [] }, "Ziyaret geçmişi temizlendi.");
                        }}
                        className="bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-600 px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Trash2 className="w-4 h-4" /> Kayıtları Sıfırla
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    {loginStatsByApt.map(stat => (
                      <div key={stat.aptNo} className="p-4 rounded-xl border bg-slate-50">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-bold text-sm">Daire {stat.aptNo}</span>
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${stat.count > 0 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                            {stat.count} Kez Girdi
                          </span>
                        </div>
                        <p className="text-xs font-medium text-slate-700">{stat.owner}</p>
                        <p className="text-[11px] text-slate-400 mt-1">Son: {stat.lastVisit}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border">
                  <h3 className="text-lg font-bold mb-4">Detaylı Son Giriş Hareketleri</h3>
                  {(data.loginLogs || []).length === 0 ? (
                    <p className="text-sm text-slate-500">Henüz sisteme giriş yapan bir daire sakini olmadı.</p>
                  ) : (
                    <div className="overflow-x-auto max-h-[500px]">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b bg-slate-50 sticky top-0">
                            <th className="p-3">Tarih & Saat</th>
                            <th className="p-3">Daire No</th>
                            <th className="p-3">Daire Sahibi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {(data.loginLogs || []).map(log => (
                            <tr key={log.id}>
                              <td className="p-3 font-mono text-xs text-slate-600">{log.timestamp}</td>
                              <td className="p-3 font-bold">Daire {log.aptNo}</td>
                              <td className="p-3">{log.owner}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'apartments' && (
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border">
                  <h3 className="text-lg font-bold mb-4">Yeni Daire Ekle</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                    <input type="text" placeholder="Daire No" value={newAptNo} onChange={(e) => setNewAptNo(e.target.value)} className="px-4 py-2.5 border rounded-xl" />
                    <input type="text" placeholder="Sahibi" value={newOwner} onChange={(e) => setNewOwner(e.target.value)} className="px-4 py-2.5 border rounded-xl" />
                    <input 
                      type="text" 
                      inputMode="numeric"
                      maxLength="4" 
                      placeholder="İlk Parola (Tel 4 Hane)" 
                      value={newPhone} 
                      onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, '').slice(0, 4))} 
                      className="px-4 py-2.5 border rounded-xl font-mono" 
                    />
                    <input type="number" step="0.01" placeholder={`Aidat (${formatMoney(defaultFee)} ₺)`} value={newFee !== "" ? newFee : defaultFee} onChange={(e) => setNewFee(e.target.value)} className="px-4 py-2.5 border rounded-xl" />
                    <button
                      disabled={Boolean(syncLockReason)}
                      onClick={async () => {
                        const trimmedNo = newAptNo.trim();
                        const trimmedOwner = newOwner.trim();
                        if (!trimmedNo || !trimmedOwner || !newPhone) return showNotification("Alanları doldurun.", true);
                        if (!isFourDigitNumber(newPhone)) return showNotification("İlk parola 4 basamaklı bir sayı olmalıdır.", true);
                        if (data.apartments.some(a => String(a.no).trim() === trimmedNo)) {
                          return showNotification(`Daire ${trimmedNo} zaten kayıtlı.`, true);
                        }
                        const updated = [...data.apartments, { id: Date.now(), no: trimmedNo, owner: trimmedOwner, phone: newPhone, monthlyFee: newFee !== "" ? round2(newFee) : defaultFee, passwordChanged: false }];
                        const ok = await commitData({ ...data, apartments: updated }, "Daire eklendi.");
                        if (ok) {
                          setNewAptNo(""); setNewOwner(""); setNewPhone(""); setNewFee("");
                        }
                      }}
                      className="bg-emerald-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl"
                    >
                      Kaydet
                    </button>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border overflow-x-auto">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h3 className="text-lg font-bold">Daire Listesi & Düzenleme</h3>
                    <label className="text-sm font-semibold flex items-center gap-2">Aidat yılı
                      <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="border rounded-lg px-3 py-2 bg-white">
                        {Array.from({ length: 7 }, (_, i) => currentYear - 3 + i).map(year => <option key={year} value={year}>{year}</option>)}
                      </select>
                    </label>
                  </div>
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b bg-slate-50">
                        <th className="p-3">Daire</th><th className="p-3">Sahibi</th><th className="p-3">Parola</th><th className="p-3">Aidat</th>
                        {MONTHS.map((m, i) => <th key={i} className="p-2 text-center">{m}</th>)}
                        <th className="p-3 text-center">Düzenle</th>
                        <th className="p-3 text-right">Sil</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {data.apartments.map(apt => (
                        <tr key={apt.id}>
                          <td className="p-3 font-bold">{apt.no}{isManagerForMonth(apt.no, selectedYear, new Date().getMonth()) && selectedYear === currentYear && <span className="ml-2 text-[10px] bg-amber-100 text-amber-800 px-2 py-1 rounded-full">Yönetici</span>}</td>
                          <td className="p-3">{apt.owner}</td>
                          <td className="p-3 font-mono">{apt.phone}</td>
                          <td className="p-3 font-semibold text-emerald-600">{formatMoney(apt.monthlyFee ?? defaultFee)} ₺</td>
                          {MONTHS.map((_, mIdx) => {
                            const key = getPaymentKey(selectedYear, apt.no, mIdx);
                            const isPaid = !!data.payments[key];
                            const isManager = isManagerForMonth(apt.no, selectedYear, mIdx);
                            return (
                              <td key={mIdx} className="p-2 text-center">
                                {isManager ? (
                                  <span title="Yönetici aylık aidattan muaf" className="inline-block text-[10px] font-bold text-amber-800 bg-amber-100 rounded px-1.5 py-1">Muaf</span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={Boolean(syncLockReason)}
                                    aria-label={`Daire ${apt.no} - ${MONTHS[mIdx]} ${selectedYear} aidatını ${isPaid ? "ödenmedi" : "ödendi"} olarak işaretle`}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      const nextPayments = {
                                        ...(data.payments || {}),
                                        [key]: !isPaid
                                      };
                                      commitData({
                                        ...data,
                                        payments: nextPayments
                                      });
                                    }}
                                    className={`w-8 h-8 rounded text-xs font-bold disabled:opacity-50 ${isPaid ? 'bg-emerald-600 text-white' : 'bg-slate-200'}`}
                                  >
                                    {isPaid ? '✓' : '•'}
                                  </button>
                                )}
                              </td>
                            );
                          })}
                          <td className="p-3 text-center">
                            <button onClick={() => setEditingApt(apt)} className="bg-blue-50 text-blue-600 hover:bg-blue-100 p-2 rounded-lg inline-flex items-center gap-1 text-xs font-semibold">
                              <Edit3 className="w-3.5 h-3.5" /> Düzenle
                            </button>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              disabled={Boolean(syncLockReason)}
                              onClick={() => {
                                if (!window.confirm(`Daire ${apt.no} silinsin mi? Bu daireye ait tüm yılların aylık aidat ve ekstra ödeme işaretleri de silinecek.`)) return;
                                const aptNo = String(apt.no);
                                const cleanedPayments = Object.fromEntries(
                                  Object.entries(data.payments || {}).filter(([paymentKey]) => {
                                    const parts = String(paymentKey).split('_');
                                    return !(parts.length >= 3 && parts[1] === aptNo);
                                  })
                                );
                                const cleanedExtraPayments = Object.fromEntries(
                                  Object.entries(data.extraPayments || {}).filter(([paymentKey]) => !String(paymentKey).endsWith(`_${aptNo}`))
                                );
                                commitData({
                                  ...data,
                                  apartments: data.apartments.filter(a => a.id !== apt.id),
                                  payments: cleanedPayments,
                                  extraPayments: cleanedExtraPayments
                                }, `Daire ${apt.no} ve ona ait ödeme işaretleri silindi.`);
                              }}
                              className="text-rose-500 disabled:opacity-50"
                              title="Daireyi ve ödeme kayıtlarını sil"
                            ><Trash2 className="w-4 h-4" /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'extras' && (
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border">
                  <h3 className="text-lg font-bold mb-4">Ekstra / Demirbaş Ekle ({selectedYear})</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <input type="text" placeholder="Kalem Adı" value={extraTitle} onChange={(e) => setExtraTitle(e.target.value)} className="px-4 py-2.5 border rounded-xl" />
                    <input type="number" step="0.01" placeholder="Daire Başı Tutar" value={extraAmount} onChange={(e) => setExtraAmount(e.target.value)} className="px-4 py-2.5 border rounded-xl" />
                    <input type="date" value={extraDate} onChange={(e) => setExtraDate(e.target.value)} className="px-4 py-2.5 border rounded-xl" />
                    <button
                      disabled={Boolean(syncLockReason)}
                      onClick={async () => {
                        const trimmed = extraTitle.trim();
                        const numeric = Number(extraAmount);
                        if (!trimmed) return showNotification("Kalem adı girin.", true);
                        if (!Number.isFinite(numeric) || numeric <= 0) return showNotification("Geçerli bir tutar girin.", true);
                        const ok = await commitData({ ...data, extraItems: [{ id: Date.now(), title: trimmed, amountPerApt: round2(numeric), date: extraDate }, ...(data.extraItems || [])] }, "Ekstra eklendi.");
                        if (ok) {
                          setExtraTitle(""); setExtraAmount("");
                        }
                      }}
                      className="bg-indigo-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl"
                    >
                      Ekle
                    </button>
                  </div>
                </div>
                {yearExtraItems.length === 0 ? (
                  <div className="bg-white p-6 rounded-2xl border text-sm text-slate-500">
                    {selectedYear} yılı için ekstra / demirbaş kaydı bulunmuyor.
                  </div>
                ) : (
                  yearExtraItems.map(item => (
                    <div key={item.id} className="bg-white p-6 rounded-2xl border">
                      <div className="flex justify-between items-center mb-4 pb-2 border-b">
                        <h4 className="font-bold">{item.title} ({formatMoney(item.amountPerApt)} ₺ / Daire • {item.date})</h4>
                        <button disabled={Boolean(syncLockReason)} onClick={() => commitData({ ...data, extraItems: data.extraItems.filter(i => i.id !== item.id) }, "Ekstra kalemi silindi.")} className="text-rose-600 text-xs disabled:opacity-50"><Trash2 className="w-4 h-4 inline" /> Sil</button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                        {data.apartments.map(apt => {
                          const key = `${item.id}_${apt.no}`;
                          const isPaid = !!data.extraPayments?.[key];
                          return (
                            <button key={apt.id} disabled={Boolean(syncLockReason)} onClick={() => commitData({ ...data, extraPayments: { ...(data.extraPayments || {}), [key]: !isPaid } })} className={`p-3 rounded-xl border text-left flex justify-between items-center disabled:opacity-50 ${isPaid ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-slate-50'}`}>
                              <span className="font-bold text-xs">Daire {apt.no}</span>
                              <span className={`w-5 h-5 rounded flex items-center justify-center text-xs ${isPaid ? 'bg-emerald-600 text-white' : 'bg-slate-200'}`}>{isPaid ? '✓' : ''}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'finances' && (
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border">
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><FileText className="w-5 h-5 text-emerald-600" /> Harcama Kalemi & Fiş Bağlantısı / Görseli Ekle</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <input type="text" placeholder="Harcama Açıklaması" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} className="px-4 py-2.5 border rounded-xl" />
                      <input type="number" step="0.01" placeholder="Tutar (₺)" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} className="px-4 py-2.5 border rounded-xl" />
                      <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} className="px-4 py-2.5 border rounded-xl" />
                      <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className="px-4 py-2.5 border rounded-xl bg-white">
                        {EXPENSE_CATEGORIES.map(cat => (
                          <option key={cat.value} value={cat.value}>{cat.label}</option>
                        ))}
                      </select>
                      <input
                        type="url"
                        placeholder="Google Drive Fiş Linki (İsteğe Bağlı)"
                        value={expReceiptUrl}
                        onChange={(e) => {
                          setExpReceiptUrl(e.target.value);
                          if (e.target.value.trim()) setExpReceipt("");
                        }}
                        className="sm:col-span-2 px-4 py-2.5 border rounded-xl text-sm"
                      />
                    </div>

                    <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold">Fiş / Fatura Görseli veya Drive Linki</p>
                          <p className="text-xs text-slate-500">
                            {expReceiptUrl.trim()
                              ? "Google Drive linki kullanılacak (1 MB sınırını yormaz) ✓"
                              : expReceipt
                                ? "Fotoğraf eklendi ✓"
                                : "Drive linki yapıştırın veya küçük bir fotoğraf seçin"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <label className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 bg-white border rounded-xl text-sm font-semibold cursor-pointer shadow-sm">
                          <span>{expReceipt ? "Değiştir" : "Fotoğraf Seç"}</span>
                          <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                        </label>
                        {(expReceipt || expReceiptUrl) && (
                          <button
                            type="button"
                            onClick={() => {
                              setExpReceipt("");
                              setExpReceiptUrl("");
                            }}
                            className="bg-rose-50 text-rose-600 px-3 py-2.5 rounded-xl text-xs font-bold"
                          >
                            Kaldır
                          </button>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={savingExpense || Boolean(syncLockReason)}
                      onClick={handleAddExpense}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl shadow flex items-center justify-center gap-2"
                    >
                      <Plus className="w-5 h-5" /> {savingExpense ? "Kaydediliyor..." : "Harcamayı Kaydet"}
                    </button>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border overflow-x-auto">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h3 className="text-lg font-bold">{selectedYear} Yılı Harcamaları & Fişler</h3>
                  </div>
                  {yearExpenses.length === 0 ? (
                    <p className="text-sm text-slate-500">{selectedYear} yılı için harcama kaydı bulunmuyor.</p>
                  ) : (
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b bg-slate-50">
                          <th className="p-3">Tarih</th><th className="p-3">Kategori</th><th className="p-3">Açıklama</th><th className="p-3 text-center">Fiş</th><th className="p-3 text-right">Tutar</th><th className="p-3 text-center">Düzenle</th><th className="p-3 text-right">Sil</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {yearExpenses.map(exp => (
                          <tr key={exp.id}>
                            <td className="p-3 font-mono text-xs">{exp.date}</td>
                            <td className="p-3"><span className="bg-slate-100 px-2.5 py-1 rounded text-xs">{exp.category}</span></td>
                            <td className="p-3 font-medium">{exp.title}</td>
                            <td className="p-3 text-center">{renderReceiptAction(exp)}</td>
                            <td className="p-3 text-right font-bold text-rose-600">-{formatMoney(exp.amount)} ₺</td>
                            <td className="p-3 text-center">
                              <button
                                type="button"
                                onClick={() => setEditingExpense({ ...exp })}
                                className="bg-blue-50 text-blue-600 hover:bg-blue-100 p-2 rounded-lg inline-flex items-center gap-1 text-xs font-semibold"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> Düzenle
                              </button>
                            </td>
                            <td className="p-3 text-right"><button type="button" disabled={Boolean(syncLockReason)} onClick={() => handleDeleteExpense(exp.id)} className="text-rose-500 disabled:opacity-50"><Trash2 className="w-4 h-4" /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'maintenance' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl border">
                  <h3 className="text-lg font-bold mb-4">Temizlik Kayıtları ({selectedYear})</h3>
                  <div className="space-y-3 bg-slate-50 p-4 rounded-xl mb-4">
                    <input type="date" value={cleaningDate} onChange={(e) => setCleaningDate(e.target.value)} className="w-full px-3 py-2 bg-white border rounded" />
                    <input type="text" placeholder="Temizliği Yapan" value={cleaningPerson} onChange={(e) => setCleaningPerson(e.target.value)} className="w-full px-3 py-2 bg-white border rounded" />
                    <input type="text" placeholder="Not" value={cleaningNote} onChange={(e) => setCleaningNote(e.target.value)} className="w-full px-3 py-2 bg-white border rounded" />
                    <button
                      disabled={Boolean(syncLockReason)}
                      onClick={async () => {
                        if (!cleaningDate || !cleaningPerson.trim()) return showNotification("Tarih ve kişi girin.", true);
                        const ok = await commitData({ ...data, cleaningLogs: [{ id: Date.now(), date: cleaningDate, person: cleaningPerson.trim(), note: cleaningNote.trim() }, ...(data.cleaningLogs || [])] }, "Temizlik eklendi.");
                        if (ok) {
                          setCleaningPerson(""); setCleaningNote("");
                        }
                      }}
                      className="w-full bg-emerald-600 disabled:opacity-50 text-white py-2 rounded text-sm font-semibold"
                    >
                      Temizlik Ekle
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {yearCleaningLogs.length === 0 ? (
                      <p className="text-xs text-slate-400">{selectedYear} yılı için temizlik kaydı bulunmuyor.</p>
                    ) : (
                      yearCleaningLogs.map(l => (
                        <div key={l.id} className="p-3 border rounded bg-white flex justify-between items-center text-sm">
                          <div><span className="font-semibold">{l.person}</span>{l.note && <p className="text-xs text-slate-500">{l.note}</p>}</div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">{l.date}</span>
                            <button disabled={Boolean(syncLockReason)} onClick={() => commitData({ ...data, cleaningLogs: data.cleaningLogs.filter(item => item.id !== l.id) }, "Temizlik kaydı silindi.")} className="text-rose-500 disabled:opacity-50"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border">
                  <h3 className="text-lg font-bold mb-4">Asansör Bakım Kayıtları ({selectedYear})</h3>
                  <div className="space-y-3 bg-slate-50 p-4 rounded-xl mb-4">
                    <input type="date" value={elevatorDate} onChange={(e) => setElevatorDate(e.target.value)} className="w-full px-3 py-2 bg-white border rounded" />
                    <input type="text" placeholder="Bakım Firması" value={elevatorCompany} onChange={(e) => setElevatorCompany(e.target.value)} className="w-full px-3 py-2 bg-white border rounded" />
                    <input type="text" placeholder="Not" value={elevatorNote} onChange={(e) => setElevatorNote(e.target.value)} className="w-full px-3 py-2 bg-white border rounded" />
                    <button
                      disabled={Boolean(syncLockReason)}
                      onClick={async () => {
                        if (!elevatorDate || !elevatorCompany.trim()) return showNotification("Tarih ve firma girin.", true);
                        const ok = await commitData({ ...data, elevatorLogs: [{ id: Date.now(), date: elevatorDate, company: elevatorCompany.trim(), note: elevatorNote.trim() }, ...(data.elevatorLogs || [])] }, "Asansör bakımı eklendi.");
                        if (ok) {
                          setElevatorCompany(""); setElevatorNote("");
                        }
                      }}
                      className="w-full bg-blue-600 disabled:opacity-50 text-white py-2 rounded text-sm font-semibold"
                    >
                      Asansör Bakımı Ekle
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {yearElevatorLogs.length === 0 ? (
                      <p className="text-xs text-slate-400">{selectedYear} yılı için asansör bakım kaydı bulunmuyor.</p>
                    ) : (
                      yearElevatorLogs.map(l => (
                        <div key={l.id} className="p-3 border rounded bg-white flex justify-between items-center text-sm">
                          <div><span className="font-semibold">{l.company}</span>{l.note && <p className="text-xs text-slate-500">{l.note}</p>}</div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">{l.date}</span>
                            <button disabled={Boolean(syncLockReason)} onClick={() => commitData({ ...data, elevatorLogs: data.elevatorLogs.filter(item => item.id !== l.id) }, "Asansör kaydı silindi.")} className="text-rose-500 disabled:opacity-50"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl border md:col-span-2 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h3 className="text-lg font-bold mb-1">Sakin Ekranı Kasa ve Harcama Görünürlüğü</h3>
                    <p className="text-sm text-slate-500">
                      Sakin panelinde “Toplam Harcanan”, “Kasada Kalan” ve “Kategoriye Göre Harcama Dağılımı” alanlarının görünüp görünmeyeceğini belirler.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(syncLockReason)}
                    onClick={handleToggleResidentTotals}
                    className={`px-5 py-2.5 rounded-xl font-semibold text-sm disabled:opacity-50 ${
                      data.showResidentTotals
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                    }`}
                  >
                    {data.showResidentTotals ? "Şu An Açık (Gizlemek İçin Tıkla)" : "Şu An Kapalı (Açmak İçin Tıkla)"}
                  </button>
                </div>

                <div className="bg-white p-6 rounded-2xl border md:col-span-2">
                  <h3 className="text-lg font-bold mb-2">Apartman Duyuru Panosu Yönetimi</h3>
                  <p className="text-sm text-slate-500 mb-3">Buraya yazdığınız duyuru tüm sakinlerin ana ekranında en üstte renkli duyuru olarak görünür.</p>
                  <textarea rows="3" value={announcementInput} onChange={(e) => setAnnouncementInput(e.target.value)} className="w-full p-4 border rounded-xl text-sm" placeholder="Duyuru metnini yazın..." />
                  <button
                    disabled={Boolean(syncLockReason)}
                    onClick={() => {
                      commitData({ ...data, announcement: announcementInput }, "Duyuru güncellendi.");
                    }}
                    className="mt-3 bg-emerald-600 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl font-semibold text-sm"
                  >
                    Duyuruyu Yayınla
                  </button>
                </div>

                <div className="bg-white p-6 rounded-2xl border">
                  <h3 className="text-lg font-bold mb-2">{selectedYear} Yılı Devir / Kasa Bakiyesi</h3>
                  <p className="text-sm text-slate-500 mb-3">
                    Seçili yılın açılış kasasını elle değiştirebilir veya mevcut net kasayı tek tuşla {nextYear} yılına aktarabilirsiniz.
                  </p>
                  <div className="flex gap-3 items-center">
                    <input type="number" step="0.01" value={previousYearBalanceInput} onChange={(e) => setPreviousYearBalanceInput(e.target.value)} className="flex-1 min-w-0 px-4 py-2.5 border rounded-xl font-bold text-lg" placeholder="Devir tutarı" />
                    <span className="font-semibold text-slate-500">₺</span>
                  </div>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={Boolean(syncLockReason)}
                      onClick={handleSaveYearCarryover}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-2.5 rounded-xl font-semibold text-sm"
                    >
                      Devir Tutarını Kaydet
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(syncLockReason)}
                      onClick={handleTransferNetToNextYear}
                      className="w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white py-2.5 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-1.5"
                    >
                      <ArrowRight className="w-4 h-4" /> {nextYear}'e Devret ({formatMoney(netBalance)} ₺)
                    </button>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold mb-2">Varsayılan Aylık Aidat</h3>
                    <input type="number" step="0.01" value={defaultFeeInput} onChange={(e) => setDefaultFeeInput(e.target.value)} className="w-full px-4 py-2.5 border rounded-xl font-bold text-lg text-emerald-700" />
                  </div>
                  <div className="mt-6 flex gap-3">
                    <button
                      disabled={Boolean(syncLockReason)}
                      onClick={() => {
                        const val = Number(defaultFeeInput);
                        if (!Number.isFinite(val) || val <= 0) return showNotification("Geçerli bir aidat tutarı girin.", true);
                        commitData({ ...data, defaultMonthlyFee: round2(val) }, "Kaydedildi.");
                      }}
                      className="flex-1 bg-emerald-600 disabled:opacity-50 text-white py-2.5 rounded-xl font-semibold"
                    >
                      Kaydet
                    </button>
                    <button
                      disabled={Boolean(syncLockReason)}
                      onClick={() => {
                        const val = Number(defaultFeeInput);
                        if (!Number.isFinite(val) || val <= 0) return showNotification("Geçerli bir aidat tutarı girin.", true);
                        const rounded = round2(val);
                        commitData({ ...data, defaultMonthlyFee: rounded, apartments: data.apartments.map(a => ({ ...a, monthlyFee: rounded })) }, "Tüm dairelere uygulandı.");
                      }}
                      className="flex-1 bg-blue-600 disabled:opacity-50 text-white py-2.5 rounded-xl font-semibold"
                    >
                      Tümüne Uygula
                    </button>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border">
                  <h3 className="text-lg font-bold mb-2">Yönetici Görev Geçmişi ve Aidat Muafiyeti</h3>
                  <p className="text-sm text-slate-500 mb-4">Yeni yöneticiyi ve göreve başlama ayını seçin. Kayıt geçmişi korunur; eski yöneticinin muafiyeti bitiş ayından sonra otomatik kalkar.</p>
                  <div className="space-y-3">
                    <select value={managerAptInput} onChange={(e) => setManagerAptInput(e.target.value)} className="w-full px-4 py-2.5 border rounded-xl bg-white">
                      <option value="">Yönetici dairesi seçilmedi</option>
                      {data.apartments.map(apt => <option key={apt.id} value={apt.no}>Daire {apt.no} - {apt.owner}</option>)}
                    </select>
                    <label className="block text-xs font-semibold text-slate-600">Göreve başlama ayı (ayın 1'i esas alınır)</label>
                    <input type="date" value={managerEffectiveDate} onChange={(e) => setManagerEffectiveDate(e.target.value)} className="w-full px-4 py-2.5 border rounded-xl" />
                    <button
                      disabled={Boolean(syncLockReason)}
                      onClick={() => {
                        const nextApartmentNo = managerAptInput;
                        const effectiveDate = managerEffectiveDate;
                        if (!effectiveDate || !effectiveDate.endsWith("-01")) return showNotification("Başlangıç tarihini ayın 1'i olarak seçin.", true);
                        const history = [...(data.managerHistory || [])];
                        const openIndex = history.findIndex(item => !item.endDate);
                        if (openIndex >= 0) {
                          const previous = history[openIndex];
                          if (effectiveDate <= previous.startDate) return showNotification("Yeni görev başlangıcı önceki başlangıç tarihinden sonra olmalı.", true);
                          const end = new Date(`${effectiveDate}T00:00:00`);
                          end.setDate(end.getDate() - 1);
                          history[openIndex] = { ...previous, endDate: end.toISOString().slice(0, 10) };
                        } else if (!history.length && data.managerApartmentNo) {
                          const end = new Date(`${effectiveDate}T00:00:00`);
                          end.setDate(end.getDate() - 1);
                          history.push({ apartmentNo: data.managerApartmentNo, startDate: `${currentYear}-01-01`, endDate: end.toISOString().slice(0, 10) });
                        }
                        if (nextApartmentNo) history.push({ apartmentNo: nextApartmentNo, startDate: effectiveDate, endDate: "" });
                        commitData({ ...data, managerApartmentNo: nextApartmentNo, managerHistory: history }, nextApartmentNo ? `Daire ${nextApartmentNo} için yönetici görevi kaydedildi.` : "Yönetici görevi sonlandırıldı.");
                      }}
                      className="w-full bg-emerald-600 disabled:opacity-50 text-white py-2.5 rounded-xl font-semibold"
                    >
                      Görevlendirmeyi Kaydet
                    </button>
                  </div>
                  <div className="mt-5 border-t pt-4">
                    <h4 className="font-bold text-sm mb-2">Görev geçmişi</h4>
                    {(data.managerHistory || []).length === 0 ? <p className="text-xs text-slate-400">Henüz geçmiş kaydı yok. İlk kayıttan itibaren görev dönemleri burada tutulur.</p> :
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {[...(data.managerHistory || [])].sort((a, b) => b.startDate.localeCompare(a.startDate)).map((item, idx) => {
                          const apt = data.apartments.find(a => String(a.no) === String(item.apartmentNo));
                          return <div key={`${item.apartmentNo}_${item.startDate}_${idx}`} className="flex items-center justify-between gap-3 text-sm bg-slate-50 rounded-lg p-3">
                            <span className="min-w-0"><b>Daire {item.apartmentNo}</b>{apt ? ` - ${apt.owner}` : ""}</span>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-xs text-slate-500 text-right">{item.startDate} – {item.endDate || "Devam ediyor"}</span>
                              <button
                                type="button"
                                disabled={Boolean(syncLockReason)}
                                title="Görev kaydını sil"
                                aria-label={`Daire ${item.apartmentNo} görev kaydını sil`}
                                onClick={() => {
                                  if (!window.confirm(`Daire ${item.apartmentNo} için ${item.startDate} tarihli yönetici görev kaydı silinsin mi?`)) return;
                                  const updatedHistory = (data.managerHistory || []).filter((_, historyIndex) => historyIndex !== (data.managerHistory || []).indexOf(item));
                                  const removesActiveManager = !item.endDate && String(data.managerApartmentNo || "") === String(item.apartmentNo);
                                  commitData({
                                    ...data,
                                    managerHistory: updatedHistory,
                                    managerApartmentNo: removesActiveManager ? "" : data.managerApartmentNo
                                  }, "Yönetici görev kaydı silindi.");
                                }}
                                className="p-2 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50"
                              ><Trash2 size={16} /></button>
                            </div>
                          </div>;
                        })}
                      </div>}
                  </div>
                  <p className="text-xs text-amber-700 mt-3">Muafiyet, görevli olunan ayların tamamında uygulanır. Yalnızca aylık aidat içindir; ek ödeme / demirbaş kalemleri etkilenmez.</p>
                </div>

                <div className="bg-white p-6 rounded-2xl border flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold mb-2">Yönetici Parolası</h3>
                    <input type="password" placeholder="Yeni Parola" value={newAdminPass} onChange={(e) => setNewAdminPass(e.target.value)} className="w-full px-4 py-2.5 border rounded-xl font-mono" />
                  </div>
                  <button
                    disabled={Boolean(syncLockReason)}
                    onClick={async () => {
                      const trimmedPass = newAdminPass.trim();
                      if (!trimmedPass) return showNotification("Parola girin.", true);
                      const ok = await commitData({ ...data, adminPassword: trimmedPass }, "Parola güncellendi.");
                      if (ok) setNewAdminPass("");
                    }}
                    className="mt-6 w-full bg-slate-800 disabled:opacity-50 text-white py-2.5 rounded-xl font-semibold"
                  >
                    Parolayı Güncelle
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          (() => {
            const currentApt = data.apartments.find(a => a.no === session.aptNo);
            if (!currentApt) return <p>Daire bulunamadı.</p>;
            const aptFee = currentApt.monthlyFee !== undefined ? round2(currentApt.monthlyFee) : defaultFee;
            let paidMonthsCount = 0;
            MONTHS.forEach((_, idx) => {
              if (!isManagerForMonth(currentApt.no, selectedYear, idx) && data.payments[getPaymentKey(selectedYear, currentApt.no, idx)]) paidMonthsCount++;
            });
            const totalFeePaid = round2(paidMonthsCount * aptFee);
            const totalExtraPaid = round2(yearExtraItems.reduce((acc, item) => data.extraPayments?.[`${item.id}_${currentApt.no}`] ? acc + round2(item.amountPerApt || 0) : acc, 0));
            const residentTotalPaid = round2(totalFeePaid + totalExtraPaid);

            const lastTwoCleanings = [...yearCleaningLogs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2);
            const lastTwoElevators = [...yearElevatorLogs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2);
            const lastFiveExpenses = [...yearExpenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
            const isFirstLogin = !currentApt.passwordChanged;

            return (
              <div className="space-y-6 max-w-5xl mx-auto">
                {isFirstLogin && (
                  <div className="bg-rose-50 border-2 border-rose-400 text-rose-950 p-5 rounded-2xl shadow-md">
                    <div className="flex items-start gap-3">
                      <Lock className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="font-bold text-base text-rose-900">İlk Giriş Güvenlik Uyarısı: Parolanızı Değiştirin</h4>
                        <p className="text-xs text-rose-800 mt-1">
                          Sisteme ilk defa telefon numaranızın son 4 hanesiyle giriş yaptınız. Güvenliğiniz için lütfen kendinize özel <strong>4 basamaklı bir sayı</strong> belirleyerek parolanızı güncelleyin.
                        </p>
                        <div className="mt-3 flex flex-col sm:flex-row gap-2 max-w-md">
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength="4"
                            placeholder="4 basamaklı sayı girin"
                            value={residentNewPassword}
                            onChange={(e) => setResidentNewPassword(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            className="flex-1 px-4 py-2 bg-white border border-rose-300 rounded-xl font-mono text-sm"
                          />
                          <button
                            disabled={Boolean(syncLockReason)}
                            onClick={async () => {
                              if (!isFourDigitNumber(residentNewPassword)) {
                                return showNotification("Lütfen 4 basamaklı bir sayı girin.", true);
                              }
                              const ok = await commitData({
                                ...data,
                                apartments: data.apartments.map(a =>
                                  a.no === currentApt.no ? { ...a, phone: residentNewPassword, passwordChanged: true } : a
                                )
                              }, "Yeni parolanız başarıyla kaydedildi.");
                              if (ok) setResidentNewPassword("");
                            }}
                            className="bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-semibold px-5 py-2 rounded-xl text-sm"
                          >
                            Parolayı Kaydet
                          </button>
                        </div>
                        <p className="text-[11px] font-semibold text-rose-700 mt-1.5">* Uyarı: Parola alanına 4 basamaklı sayı girin (Örn: 1453).</p>
                      </div>
                    </div>
                  </div>
                )}

                {data.announcement && (
                  <div className="bg-amber-50 border-l-4 border-amber-500 text-amber-900 p-4 rounded-2xl shadow-sm flex items-start gap-3">
                    <Bell className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-sm">Apartman Duyurusu</h4>
                      <p className="text-xs mt-1 leading-relaxed">{data.announcement}</p>
                    </div>
                  </div>
                )}

                <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-6 rounded-3xl flex flex-col md:flex-row justify-between items-center gap-4">
                  <div>
                    <span className="bg-white/20 text-xs px-3 py-1 rounded-full">Daire {currentApt.no} • {selectedYear}</span>
                    <h2 className="text-2xl font-bold mt-2">Hoş Geldiniz, {currentApt.owner}</h2>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <div className="bg-white/10 p-3 rounded-2xl text-center min-w-[110px]">
                      <p className="text-[11px] text-blue-200">Toplam Ödemeniz</p>
                      <p className="text-lg font-bold">{formatMoney(residentTotalPaid)} ₺</p>
                    </div>
                    {data.showResidentTotals && (
                      <>
                        <div className="bg-white/10 p-3 rounded-2xl text-center min-w-[110px]">
                          <p className="text-[11px] text-blue-200">Toplam Harcanan</p>
                          <p className="text-lg font-bold text-rose-300">{formatMoney(totalExpenses)} ₺</p>
                        </div>
                        <div className="bg-white/10 p-3 rounded-2xl text-center min-w-[110px]">
                          <p className="text-[11px] text-blue-200">Kasada Kalan</p>
                          <p className="text-lg font-bold text-emerald-300">{formatMoney(netBalance)} ₺</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {data.showResidentTotals && (
                  <div className="bg-white p-6 rounded-2xl border">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <Layers className="w-5 h-5 text-emerald-600" /> {selectedYear} Yılı Kategoriye Göre Harcama Dağılımı
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      {Object.entries(expensesByCategory).map(([cat, amt]) => (
                        <div key={cat} className="p-4 rounded-xl border bg-slate-50">
                          <p className="text-xs text-slate-500 font-medium">{cat}</p>
                          <p className="text-lg font-bold text-rose-600 mt-1">{formatMoney(amt)} ₺</p>
                        </div>
                      ))}
                      {Object.keys(expensesByCategory).length === 0 && (
                        <p className="text-xs text-slate-400">{selectedYear} yılı için harcama bulunmuyor.</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="bg-white p-6 rounded-2xl border">
                  <h3 className="text-lg font-bold mb-3 flex items-center gap-2"><MessageSquarePlus className="w-5 h-5 text-blue-600" /> Yönetime Arıza veya Öneri Bildir</h3>
                  <div className="space-y-3">
                    <div className="flex gap-3">
                      <select value={newRequestCat} onChange={(e) => setNewRequestCat(e.target.value)} className="px-4 py-2 border rounded-xl text-sm bg-slate-50 font-semibold">
                        <option value="Arıza">Arıza / Şikayet</option>
                        <option value="Öneri">Öneri / İstek</option>
                      </select>
                    </div>
                    <textarea rows="2" value={newRequestText} onChange={(e) => setNewRequestText(e.target.value)} placeholder="Bildirmek istediğiniz arıza veya öneriyi yazın..." className="w-full p-3 border rounded-xl text-sm bg-slate-50" />
                    <button
                      disabled={Boolean(syncLockReason)}
                      onClick={async () => {
                        if (!newRequestText.trim()) return showNotification("Lütfen bir açıklama yazın.", true);
                        const newReq = {
                          id: Date.now(),
                          aptNo: currentApt.no,
                          owner: currentApt.owner,
                          category: newRequestCat,
                          text: newRequestText.trim(),
                          date: new Date().toLocaleDateString('tr-TR'),
                          resolved: false
                        };
                        const ok = await commitData({ ...data, requests: [newReq, ...(data.requests || [])] }, "Talebiniz yöneticiye iletildi.");
                        if (ok) setNewRequestText("");
                      }}
                      className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold px-6 py-2 rounded-xl text-sm"
                    >
                      Bildirimi Gönder
                    </button>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h3 className="text-lg font-bold">Aylık Aidat Durumu</h3>
                    <label className="text-sm font-semibold flex items-center gap-2">Yıl
                      <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="border rounded-lg px-3 py-2 bg-white">
                        {Array.from({ length: 7 }, (_, i) => currentYear - 3 + i).map(year => <option key={year} value={year}>{year}</option>)}
                      </select>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                    {MONTHS.map((m, idx) => {
                      const isManagerThisMonth = isManagerForMonth(currentApt.no, selectedYear, idx);
                      const isPaid = !!data.payments[getPaymentKey(selectedYear, currentApt.no, idx)];
                      return (
                        <div key={idx} className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 ${isManagerThisMonth ? 'bg-amber-50 border-amber-200 text-amber-800' : isPaid ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-slate-50'}`}>
                          <span className="text-xs font-semibold">{m}</span>
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${isManagerThisMonth ? 'bg-amber-100 text-amber-800' : isPaid ? 'bg-emerald-600 text-white' : 'bg-slate-200'}`}>{isManagerThisMonth ? 'Muaf' : isPaid ? 'Ödendi' : 'Bekliyor'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border">
                  <h3 className="text-lg font-bold mb-4">Ekstra / Demirbaş Ödemelerim ({selectedYear})</h3>
                  {yearExtraItems.length === 0 ? (
                    <p className="text-sm text-slate-500">{selectedYear} yılı için eklenmiş bir ekstra ödeme kalemi bulunmuyor.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {yearExtraItems.map(item => {
                        const isPaid = !!data.extraPayments?.[`${item.id}_${currentApt.no}`];
                        return (
                          <div key={item.id} className={`p-4 rounded-xl border flex justify-between items-center ${isPaid ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50'}`}>
                            <div>
                              <p className="font-bold text-sm">{item.title}</p>
                              <p className="text-xs text-slate-500 mt-0.5">Tarih: {item.date} • Tutar: <span className="font-semibold text-slate-700">{formatMoney(item.amountPerApt)} ₺</span></p>
                            </div>
                            <span className={`text-xs font-bold px-3 py-1 rounded-full ${isPaid ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-800'}`}>
                              {isPaid ? 'Ödendi ✓' : 'Ödenmedi'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="bg-white p-6 rounded-2xl border">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h3 className="text-lg font-bold">Son Harcamalar ({selectedYear})</h3>
                      <p className="text-xs text-slate-500">Seçili yıl bütçesinden yapılan en son harcamalar</p>
                    </div>
                    {yearExpenses.length > 5 && (
                      <button onClick={() => setShowAllExpensesModal(true)} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition">
                        <Eye className="w-4 h-4 text-emerald-600" /> Tüm Harcamaları Gör ({yearExpenses.length})
                      </button>
                    )}
                  </div>
                  {yearExpenses.length === 0 ? (
                    <p className="text-xs text-slate-400">{selectedYear} yılı için harcama kaydı bulunmuyor.</p>
                  ) : (
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b bg-slate-50">
                          <th className="p-3">Tarih</th>
                          <th className="p-3">Açıklama</th>
                          <th className="p-3 text-center">Fiş</th>
                          <th className="p-3 text-right">Tutar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {lastFiveExpenses.map(exp => (
                          <tr key={exp.id}>
                            <td className="p-3 font-mono text-xs">{exp.date}</td>
                            <td className="p-3 font-medium">{exp.title}</td>
                            <td className="p-3 text-center">{renderReceiptAction(exp)}</td>
                            <td className="p-3 text-right font-bold text-rose-600">-{formatMoney(exp.amount)} ₺</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white p-6 rounded-2xl border">
                    <h3 className="text-lg font-bold mb-3">Son Yapılan Temizlikler ({selectedYear})</h3>
                    {lastTwoCleanings.length === 0 ? (
                      <p className="text-xs text-slate-400">{selectedYear} yılı için temizlik kaydı bulunmuyor.</p>
                    ) : (
                      <div className="space-y-2">
                        {lastTwoCleanings.map(l => (
                          <div key={l.id} className="p-3 border rounded-xl bg-slate-50 flex justify-between items-center text-sm">
                            <div>
                              <span className="font-semibold text-slate-800">{l.person}</span>
                              {l.note && <p className="text-xs text-slate-500">{l.note}</p>}
                            </div>
                            <span className="font-mono text-xs bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">{l.date}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white p-6 rounded-2xl border">
                    <h3 className="text-lg font-bold mb-3">Son Asansör Bakımları ({selectedYear})</h3>
                    {lastTwoElevators.length === 0 ? (
                      <p className="text-xs text-slate-400">{selectedYear} yılı için asansör bakım kaydı bulunmuyor.</p>
                    ) : (
                      <div className="space-y-2">
                        {lastTwoElevators.map(l => (
                          <div key={l.id} className="p-3 border rounded-xl bg-slate-50 flex justify-between items-center text-sm">
                            <div>
                              <span className="font-semibold text-slate-800">{l.company}</span>
                              {l.note && <p className="text-xs text-slate-500">{l.note}</p>}
                            </div>
                            <span className="font-mono text-xs bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full">{l.date}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border max-w-md">
                  <h3 className="text-lg font-bold mb-1">Parola Değiştir</h3>
                  <p className="text-xs text-slate-500 mb-3">Yeni parolanızı belirlemek için 4 basamaklı sayı girin.</p>
                  <div className="space-y-3">
                    <input 
                      type="password" 
                      inputMode="numeric"
                      maxLength="4" 
                      placeholder="4 basamaklı sayı girin" 
                      value={residentNewPassword} 
                      onChange={(e) => setResidentNewPassword(e.target.value.replace(/\D/g, '').slice(0, 4))} 
                      className="w-full px-4 py-2.5 border rounded-xl font-mono" 
                    />
                    <button
                      disabled={Boolean(syncLockReason)}
                      onClick={async () => {
                        if (!isFourDigitNumber(residentNewPassword)) return showNotification("Lütfen 4 basamaklı bir sayı girin.", true);
                        const ok = await commitData({ 
                          ...data, 
                          apartments: data.apartments.map(a => a.no === currentApt.no ? { ...a, phone: residentNewPassword, passwordChanged: true } : a) 
                        }, "Parolanız güncellendi.");
                        if (ok) setResidentNewPassword("");
                      }}
                      className="bg-blue-600 disabled:opacity-50 text-white font-semibold px-6 py-2.5 rounded-xl text-sm"
                    >
                      Parolayı Güncelle
                    </button>
                  </div>
                </div>
              </div>
            );
          })()
        )}
      </main>

      <footer className="bg-white border-t py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-slate-500">© {Math.max(2026, currentYear)} Çağ Trio Apartmanı C Blok</div>
      </footer>
    </div>
  );
}

