import { useState, useMemo, useEffect, useRef, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const Canvas3D = lazy(() => import('./Canvas3D'));

const INITIAL_SPACES = [
  {
    id: 'sp-1',
    title: 'WebGL & Three.js Shader Lab',
    category: '3D & WebGL',
    host: 'Usman Ali',
    verified: true,
    participants: 28,
    gapTime: 'Live Now • 45m left',
    tags: ['Three.js', 'GLSL', 'React'],
    accent: '#d946ef',
  },
  {
    id: 'sp-2',
    title: 'CS & Algorithms Sprint Room',
    category: 'Study Jams',
    host: 'Ayesha K.',
    verified: true,
    participants: 19,
    gapTime: 'Lecture Gap • 30m left',
    tags: ['DSA', 'LeetCode', 'Peer Review'],
    accent: '#a855f7',
  },
  {
    id: 'sp-3',
    title: 'PopIn 3D Rooftop Lounge',
    category: 'Lounge & Hangout',
    host: 'Zain M.',
    verified: true,
    participants: 42,
    gapTime: 'Open Session',
    tags: ['Coffee Chat', 'Music', 'Networking'],
    accent: '#ec4899',
  },
  {
    id: 'sp-4',
    title: 'UI/UX & Framer Motion Critiques',
    category: '3D & WebGL',
    host: 'Sara T.',
    verified: true,
    participants: 15,
    gapTime: 'Live Now • 20m left',
    tags: ['Figma', 'Motion', 'Design Systems'],
    accent: '#8b5cf6',
  },
  {
    id: 'sp-5',
    title: 'Startup Pitch & Founder Deck Review',
    category: 'Study Jams',
    host: 'Bilal R.',
    verified: true,
    participants: 24,
    gapTime: 'Free Slot • 50m left',
    tags: ['Entrepreneurship', 'SaaS', 'Pitch'],
    accent: '#d946ef',
  },
  {
    id: 'sp-6',
    title: 'Late Night PC Optimization & Gaming Hub',
    category: 'Lounge & Hangout',
    host: 'Hamza S.',
    verified: false,
    participants: 36,
    gapTime: 'Open Lobby',
    tags: ['Frame Gen', 'Hardware', 'Squad'],
    accent: '#a855f7',
  },
];

const ARCHITECTURE_FEATURES = [
  {
    tag: '01 / CRYSTAL 3D ENGINE',
    title: 'Interactive WebGL Spaces',
    desc: 'Renders real-time faceted 3D geometries, dynamic studio lighting, and responsive shaders directly inside your browser at 60fps.',
    metric: 'GPU-Accelerated R3F',
  },
  {
    tag: '02 / INSTANT PRESENCE',
    title: 'Dual Social & Focus Modes',
    desc: 'Switch seamlessly between Social Hangout mode during free lecture gaps and Deep Focus mode for collaborative sprints.',
    metric: 'Real-Time Status Sync',
  },
  {
    tag: '03 / VERIFIED SECURITY',
    title: 'Two-Step Protected Access',
    desc: 'Every PopIn session is guarded by 6-digit multi-factor email verification so your rooms, prototypes, and identity stay protected.',
    metric: 'EmailJS 2FA Verified',
  },
];

const CATEGORIES = ['All Spaces', '3D & WebGL', 'Study Jams', 'Lounge & Hangout'];

const STATUS_MODES = [
  { label: 'Available to Pop In', color: '#4ade80' },
  { label: 'In a Study Jam', color: '#c084fc' },
  { label: 'Deep Focus Mode', color: '#f472b6' },
];

const loadStoredArray = (key, fallback, allowEmpty = false) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    return allowEmpty || parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const loadStoredStatus = () => {
  try {
    const raw = localStorage.getItem('popin_status_index');
    const parsed = Number.parseInt(raw, 10);
    return Number.isInteger(parsed) && parsed >= 0 && parsed < STATUS_MODES.length
      ? parsed
      : 0;
  } catch {
    return 0;
  }
};

const getNextSpaceId = (currentSpaces) => {
  const maxId = currentSpaces.reduce((max, space) => {
    const parsed = Number.parseInt(String(space.id).replace('sp-', ''), 10);
    return Number.isFinite(parsed) && parsed > max ? parsed : max;
  }, 0);
  return `sp-${maxId + 1}`;
};

const LandingPage = ({ user, onLogout }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All Spaces');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusIndex, setStatusIndex] = useState(loadStoredStatus);
  const [joinedIds, setJoinedIds] = useState(() =>
    loadStoredArray('popin_joined_ids', ['sp-1'], true)
  );
  const [spaces, setSpaces] = useState(() =>
    loadStoredArray('popin_spaces', INITIAL_SPACES, false)
  );
  const [toast, setToast] = useState(null);

  // Create Space Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('3D & WebGL');
  const [newTags, setNewTags] = useState('');

  const titleInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = (message) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('popin_spaces', JSON.stringify(spaces));
    } catch {
      // Ignore storage quota errors
    }
  }, [spaces]);

  useEffect(() => {
    try {
      localStorage.setItem('popin_joined_ids', JSON.stringify(joinedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [joinedIds]);

  useEffect(() => {
    try {
      localStorage.setItem('popin_status_index', String(statusIndex));
    } catch {
      // Ignore storage quota errors
    }
  }, [statusIndex]);

  // Modal keyboard support (Escape to close), focus, and scroll lock
  useEffect(() => {
    if (!isModalOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      titleInputRef.current?.focus();
    }, 60);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen]);

  const displayName = user?.name || user?.email?.split('@')[0] || 'Usman Ali';
  const currentStatus = STATUS_MODES[statusIndex];

  const filteredSpaces = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return spaces.filter((space) => {
      const matchesCategory =
        activeCategory === 'All Spaces' || space.category === activeCategory;
      const matchesSearch =
        !query ||
        space.title.toLowerCase().includes(query) ||
        space.host.toLowerCase().includes(query) ||
        space.tags.some((t) => t.toLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });
  }, [spaces, activeCategory, searchQuery]);

  const handleCycleStatus = () => {
    const nextIndex = (statusIndex + 1) % STATUS_MODES.length;
    setStatusIndex(nextIndex);
    showToast(`Status set to ${STATUS_MODES[nextIndex].label}`);
  };

  const handleToggleJoin = (space) => {
    const alreadyJoined = joinedIds.includes(space.id);
    setJoinedIds((prev) =>
      alreadyJoined ? prev.filter((item) => item !== space.id) : [...prev, space.id]
    );
    showToast(
      alreadyJoined ? `Left "${space.title}"` : `Popped into "${space.title}"`
    );
  };

  const handleTagClick = (tag) => {
    setActiveCategory('All Spaces');
    setSearchQuery(tag);
  };

  const handleCreateSpace = (e) => {
    e.preventDefault();
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) return;

    const created = {
      id: getNextSpaceId(spaces),
      title: cleanTitle,
      category: newCategory,
      host: displayName,
      verified: true,
      participants: 0, // +1 comes from joinedIds so initial count reads "1 in room"
      gapTime: 'Just Launched • 60m left',
      tags: newTags
        ? newTags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 3)
        : ['Live Space', 'PopIn'],
      accent: '#d946ef',
      isCustom: true,
    };

    setSpaces((prev) => [created, ...prev]);
    setJoinedIds((prev) => [created.id, ...prev]);
    setActiveCategory('All Spaces');
    setSearchQuery('');
    setNewTitle('');
    setNewTags('');
    setIsModalOpen(false);
    showToast(`Launched "${cleanTitle}"`);
  };

  const handleDeleteSpace = (id, title) => {
    setSpaces((prev) => prev.filter((s) => s.id !== id));
    setJoinedIds((prev) => prev.filter((item) => item !== id));
    showToast(`Removed "${title}"`);
  };

  return (
    <div className="pi-home">
      <style>{`
        .pi-home {
          position: relative;
          width: 100%;
          min-height: 100vh;
          background: radial-gradient(circle at 55% 22%, #2a0a4a 0%, #120424 45%, #06020c 100%);
          color: #ffffff;
          display: flex;
          flex-direction: column;
          overflow-x: hidden;
        }

        .top-glow-bar {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 5px;
          background: linear-gradient(90deg, #581c87, #d946ef, #a855f7, #581c87);
          z-index: 60;
        }

        /* ==================== 1. STICKY HEADER ==================== */
        .pi-header {
          position: sticky;
          top: 0;
          z-index: 50;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 18px 56px;
          background: rgba(6, 2, 12, 0.72);
          -webkit-backdrop-filter: blur(18px);
          backdrop-filter: blur(18px);
          border-bottom: 1px solid rgba(255, 255, 255, 0.09);
        }

        .pi-header-left {
          display: flex;
          align-items: center;
          gap: 36px;
        }

        .pi-brand {
          font-size: 19px;
          font-weight: 800;
          letter-spacing: 0.3px;
          display: flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: #ffffff;
        }

        .pi-brand span.highlight {
          color: #e879f9;
        }

        .pi-brand-dot {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #d946ef;
          box-shadow: 0 0 14px #d946ef;
        }

        .pi-nav {
          display: flex;
          align-items: center;
          gap: 30px;
          font-size: 13px;
          font-weight: 500;
        }

        .pi-nav a {
          color: rgba(255, 255, 255, 0.75);
          text-decoration: none;
          transition: color 0.2s;
        }

        .pi-nav a:hover {
          color: #ffffff;
        }

        .pi-header-right {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .pi-status-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 13px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.14);
          font-size: 11.5px;
          color: #e2e8f0;
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
        }

        .pi-status-pill:hover {
          border-color: rgba(217, 70, 239, 0.5);
          background: rgba(88, 28, 135, 0.25);
        }

        .pi-user-chip {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 5px 12px 5px 6px;
          border-radius: 999px;
          background: rgba(88, 28, 135, 0.3);
          border: 1px solid rgba(216, 180, 254, 0.25);
          font-size: 12px;
          font-weight: 600;
        }

        .pi-avatar {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: linear-gradient(135deg, #d946ef, #7e22ce);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 800;
          color: #ffffff;
        }

        .pi-logout-btn {
          background: transparent;
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.35);
          border-radius: 8px;
          padding: 7px 14px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .pi-logout-btn:hover {
          background: #ffffff;
          color: #090214;
        }

        .pi-mobile-toggle {
          display: none;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.25);
          color: #fff;
          border-radius: 8px;
          padding: 6px 12px;
          font-size: 13px;
          cursor: pointer;
        }

        /* ==================== 2. MAIN CONTAINER ==================== */
        .pi-main {
          position: relative;
          z-index: 10;
          flex: 1;
          max-width: 1260px;
          width: 100%;
          margin: 0 auto;
          padding: 40px 56px 100px;
          scroll-margin-top: 84px;
        }

        /* HERO SECTION */
        .pi-hero {
          min-height: 74vh;
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          align-items: center;
          gap: 40px;
          padding: 28px 0 48px;
        }

        .pi-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          border-radius: 999px;
          border: 1px solid rgba(217, 70, 239, 0.45);
          background: rgba(88, 28, 135, 0.35);
          -webkit-backdrop-filter: blur(8px);
          backdrop-filter: blur(8px);
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          color: #f0abfc;
          margin-bottom: 22px;
        }

        .pi-hero-title {
          font-size: 54px;
          font-weight: 800;
          line-height: 1.08;
          letter-spacing: -1.5px;
          margin-bottom: 18px;
        }

        .pi-hero-title span {
          background: linear-gradient(90deg, #ffffff 0%, #f0abfc 55%, #d946ef 100%);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .pi-hero-sub {
          font-size: 15px;
          line-height: 1.7;
          color: rgba(255, 255, 255, 0.82);
          max-width: 520px;
          margin-bottom: 30px;
          text-shadow: 0 2px 12px rgba(0, 0, 0, 0.85);
        }

        .pi-hero-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 42px;
        }

        .pi-btn-white {
          padding: 13px 26px;
          border-radius: 10px;
          border: none;
          background: #ffffff;
          color: #090214;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
          box-shadow: 0 8px 25px rgba(255, 255, 255, 0.22);
        }

        .pi-btn-glass {
          padding: 13px 24px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.42);
          background: rgba(15, 4, 30, 0.55);
          -webkit-backdrop-filter: blur(10px);
          backdrop-filter: blur(10px);
          color: #ffffff;
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
        }

        /* Hero Telemetry Stats Bar */
        .pi-stats-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 14px;
          max-width: 510px;
        }

        .pi-stat-box {
          padding: 14px 16px;
          border-radius: 12px;
          background: rgba(15, 4, 30, 0.52);
          -webkit-backdrop-filter: blur(12px);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.12);
        }

        .pi-stat-val {
          font-size: 20px;
          font-weight: 800;
          color: #ffffff;
        }

        .pi-stat-lbl {
          font-size: 11px;
          color: #c4b5fd;
          margin-top: 2px;
        }

        /* Right Hero Column: Editorial Card + Live Radar */
        .pi-hero-right {
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          align-items: flex-end;
          min-height: 420px;
        }

        .pi-side-panel {
          max-width: 360px;
          padding: 22px 24px;
          border-radius: 16px;
          background: rgba(12, 4, 26, 0.62);
          -webkit-backdrop-filter: blur(16px);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
        }

        .pi-side-panel-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
          font-size: 11px;
          font-weight: 700;
          color: #e879f9;
          letter-spacing: 0.8px;
          text-transform: uppercase;
        }

        .pi-side-panel p {
          font-size: 12px;
          line-height: 1.68;
          color: rgba(255, 255, 255, 0.86);
        }

        /* ==================== 3. LIVE SPACES DIRECTORY ==================== */
        .pi-section {
          margin-top: 84px;
          scroll-margin-top: 92px;
        }

        .pi-section-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 28px;
        }

        .pi-section-title {
          font-size: 30px;
          font-weight: 800;
          letter-spacing: -0.6px;
        }

        .pi-section-sub {
          font-size: 13px;
          color: #c4b5fd;
          margin-top: 6px;
        }

        /* Filter & Search Bar */
        .pi-controls-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 26px;
          padding: 12px 16px;
          border-radius: 14px;
          background: rgba(15, 4, 30, 0.55);
          -webkit-backdrop-filter: blur(14px);
          backdrop-filter: blur(14px);
          border: 1px solid rgba(255, 255, 255, 0.12);
        }

        .pi-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .pi-tab {
          padding: 7px 14px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 600;
          border: 1px solid transparent;
          background: transparent;
          color: rgba(255, 255, 255, 0.7);
          cursor: pointer;
          transition: all 0.2s;
        }

        .pi-tab:hover:not(.active) {
          color: #ffffff;
          background: rgba(255, 255, 255, 0.06);
        }

        .pi-tab.active {
          background: #ffffff;
          color: #090214;
        }

        .pi-search-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .pi-search {
          min-width: 240px;
          padding: 8px 32px 8px 14px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.25);
          background: rgba(6, 2, 12, 0.65);
          color: #ffffff;
          font-size: 12.5px;
          outline: none;
          transition: border-color 0.2s;
        }

        .pi-search:focus {
          border-color: #d946ef;
        }

        .pi-search-clear {
          position: absolute;
          right: 8px;
          background: transparent;
          border: none;
          color: rgba(255, 255, 255, 0.55);
          font-size: 12px;
          cursor: pointer;
          padding: 2px 5px;
          line-height: 1;
        }

        .pi-search-clear:hover {
          color: #ffffff;
        }

        /* Spaces Grid */
        .pi-grid-3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 22px;
        }

        .pi-space-card {
          background: rgba(15, 4, 30, 0.62);
          -webkit-backdrop-filter: blur(16px);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.15);
          border-radius: 16px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          transition: border-color 0.25s, box-shadow 0.25s;
        }

        .pi-space-card:hover {
          border-color: rgba(217, 70, 239, 0.65);
          box-shadow: 0 16px 40px rgba(88, 28, 135, 0.35);
        }

        .pi-card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          margin-bottom: 14px;
        }

        .pi-cat-pill {
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.7px;
          padding: 4px 10px;
          border-radius: 999px;
          background: rgba(217, 70, 239, 0.16);
          color: #f0abfc;
          border: 1px solid rgba(217, 70, 239, 0.35);
        }

        .pi-gap-time {
          font-size: 11px;
          color: #4ade80;
          font-weight: 600;
        }

        .pi-space-card h3 {
          font-size: 18px;
          font-weight: 700;
          line-height: 1.35;
          margin-bottom: 10px;
        }

        .pi-host-row {
          font-size: 12px;
          color: rgba(255, 255, 255, 0.72);
          margin-bottom: 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }

        .pi-delete-btn {
          background: transparent;
          border: none;
          color: rgba(248, 113, 113, 0.8);
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          padding: 2px 6px;
          border-radius: 4px;
          transition: color 0.2s, background 0.2s;
        }

        .pi-delete-btn:hover {
          color: #fca5a5;
          background: rgba(248, 113, 113, 0.12);
        }

        .pi-tags-row {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 20px;
        }

        .pi-tag {
          font-size: 11px;
          padding: 3px 9px;
          border-radius: 6px;
          border: none;
          background: rgba(255, 255, 255, 0.06);
          color: #cbd5e1;
          cursor: pointer;
          transition: background 0.2s, color 0.2s;
        }

        .pi-tag:hover {
          background: rgba(217, 70, 239, 0.22);
          color: #f5d0fe;
        }

        .pi-card-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-top: 14px;
          border-top: 1px solid rgba(255, 255, 255, 0.09);
        }

        .pi-join-btn {
          padding: 7px 16px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          border: none;
          transition: all 0.2s;
        }

        /* ==================== 4. MODAL & TOAST ==================== */
        .pi-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 100;
          background: rgba(4, 1, 10, 0.78);
          -webkit-backdrop-filter: blur(10px);
          backdrop-filter: blur(10px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .pi-modal {
          width: 100%;
          max-width: 420px;
          background: #120424;
          border: 1px solid rgba(217, 70, 239, 0.45);
          border-radius: 18px;
          padding: 28px;
          box-shadow: 0 25px 60px rgba(0, 0, 0, 0.85);
        }

        .pi-input {
          width: 100%;
          padding: 11px 14px;
          border-radius: 9px;
          border: 1px solid rgba(255, 255, 255, 0.35);
          background: rgba(6, 2, 12, 0.7);
          color: #ffffff;
          font-size: 13px;
          outline: none;
          margin-top: 6px;
        }

        .pi-input:focus {
          border-color: #d946ef;
        }

        .pi-input option {
          background: #120424;
          color: #ffffff;
        }

        .pi-toast {
          position: fixed;
          right: 24px;
          bottom: 24px;
          z-index: 110;
          padding: 11px 18px;
          border-radius: 10px;
          background: rgba(18, 4, 36, 0.92);
          -webkit-backdrop-filter: blur(14px);
          backdrop-filter: blur(14px);
          border: 1px solid rgba(217, 70, 239, 0.5);
          color: #f5d0fe;
          font-size: 12.5px;
          font-weight: 600;
          box-shadow: 0 12px 35px rgba(0, 0, 0, 0.65);
          pointer-events: none;
        }

        /* ==================== 5. FOOTER ==================== */
        .pi-footer {
          position: relative;
          z-index: 10;
          background: rgba(6, 2, 12, 0.88);
          -webkit-backdrop-filter: blur(16px);
          backdrop-filter: blur(16px);
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          padding: 48px 56px 28px;
        }

        .pi-footer-inner {
          max-width: 1260px;
          margin: 0 auto;
        }

        .pi-footer-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 32px;
          padding-bottom: 32px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .pi-footer-links {
          display: flex;
          gap: 52px;
          font-size: 12.5px;
        }

        .pi-footer-col {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .pi-footer-col h4 {
          font-size: 11.5px;
          font-weight: 700;
          color: #e879f9;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          margin-bottom: 4px;
        }

        .pi-footer-col a {
          color: rgba(255, 255, 255, 0.7);
          text-decoration: none;
        }

        .pi-footer-col a:hover {
          color: #ffffff;
        }

        .pi-footer-bottom {
          padding-top: 22px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          font-size: 11.5px;
          color: rgba(255, 255, 255, 0.5);
        }

        /* ==================== RESPONSIVE BREAKPOINTS ==================== */
        @media (max-width: 1024px) {
          .pi-header {
            padding: 16px 28px;
          }
          .pi-main {
            padding: 28px 28px 80px;
          }
          .pi-hero {
            grid-template-columns: 1fr;
            text-align: center;
          }
          .pi-hero-sub, .pi-stats-row {
            margin-left: auto;
            margin-right: auto;
          }
          .pi-hero-actions {
            justify-content: center;
          }
          .pi-hero-right {
            min-height: auto;
            align-items: center;
          }
          .pi-grid-3 {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 680px) {
          .pi-nav, .pi-status-pill {
            display: none;
          }
          .pi-mobile-toggle {
            display: block;
          }
          .pi-header {
            padding: 14px 18px;
          }
          .pi-main {
            padding: 20px 18px 60px;
          }
          .pi-hero-title {
            font-size: 34px;
          }
          .pi-stats-row {
            grid-template-columns: 1fr;
          }
          .pi-grid-3 {
            grid-template-columns: 1fr;
          }
          .pi-search-wrap, .pi-search {
            width: 100%;
          }
          .pi-footer {
            padding: 36px 18px 20px;
          }
          .pi-toast {
            left: 18px;
            right: 18px;
            bottom: 18px;
            text-align: center;
          }
        }
      `}</style>

      {/* Top Amethyst Accent Bar */}
      <div className="top-glow-bar" />

      {/* Interactive 3D Constellation in Background */}
      <Suspense fallback={null}>
        <Canvas3D variant="home" />
      </Suspense>

      {/* ==================== 1. HEADER / NAVBAR ==================== */}
      <header className="pi-header">
        <div className="pi-header-left">
          <a href="#top" className="pi-brand">
            <span className="pi-brand-dot" />
            <div>
              Pop<span className="highlight">In</span>
            </div>
          </a>

          <nav className="pi-nav">
            <a href="#top">Overview</a>
            <a href="#spaces">Live Spaces</a>
            <a href="#architecture">Architecture</a>
            <a href="#footer">Resources</a>
          </nav>
        </div>

        <div className="pi-header-right">
          {/* Interactive Status Mode Switcher */}
          <button
            type="button"
            className="pi-status-pill"
            onClick={handleCycleStatus}
            title="Click to switch your availability mode"
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: currentStatus.color,
                boxShadow: `0 0 8px ${currentStatus.color}`,
              }}
            />
            {currentStatus.label}
          </button>

          {/* Verified User Chip */}
          <div className="pi-user-chip">
            <div className="pi-avatar">{displayName.charAt(0).toUpperCase()}</div>
            <span>{displayName}</span>
          </div>

          <button type="button" onClick={onLogout} className="pi-logout-btn">
            Log out
          </button>

          <button
            type="button"
            className="pi-mobile-toggle"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          style={{
            position: 'relative',
            zIndex: 45,
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            padding: '18px 24px',
            background: 'rgba(12, 4, 26, 0.96)',
            borderBottom: '1px solid rgba(255,255,255,0.12)',
            fontSize: '13px',
          }}
        >
          <a href="#top" onClick={() => setMobileMenuOpen(false)} style={{ color: '#fff', textDecoration: 'none' }}>Overview</a>
          <a href="#spaces" onClick={() => setMobileMenuOpen(false)} style={{ color: '#fff', textDecoration: 'none' }}>Live Spaces</a>
          <a href="#architecture" onClick={() => setMobileMenuOpen(false)} style={{ color: '#fff', textDecoration: 'none' }}>Architecture</a>
          <a href="#footer" onClick={() => setMobileMenuOpen(false)} style={{ color: '#fff', textDecoration: 'none' }}>Resources</a>
          <button
            type="button"
            onClick={handleCycleStatus}
            style={{
              alignSelf: 'flex-start',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 12px',
              borderRadius: '999px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              color: '#e2e8f0',
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: currentStatus.color,
                boxShadow: `0 0 8px ${currentStatus.color}`,
              }}
            />
            {currentStatus.label}
          </button>
        </div>
      )}

      {/* ==================== 2. MAIN BODY ==================== */}
      <main id="top" className="pi-main">
        {/* HERO SECTION */}
        <section className="pi-hero">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="pi-badge">● 2FA Verified Workspace • Welcome, {displayName}</span>
            <h1 className="pi-hero-title">
              Connect, Build & Drop Into <span>3D Digital Spaces.</span>
            </h1>
            <p className="pi-hero-sub">
              Turn free lecture gaps and creative sprints into real-time collaboration.
              PopIn blends Three.js spatial rooms, instant status presence, and verified
              student & creator hubs in one unified workspace.
            </p>

            <div className="pi-hero-actions">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setIsModalOpen(true)}
                className="pi-btn-white"
              >
                + Launch a PopIn Space
              </motion.button>
              <motion.a
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                href="#spaces"
                className="pi-btn-glass"
              >
                Browse Live Rooms ({spaces.length})
              </motion.a>
            </div>

            {/* Key Telemetry Metrics */}
            <div className="pi-stats-row">
              <div className="pi-stat-box">
                <div className="pi-stat-val">{spaces.length} Active</div>
                <div className="pi-stat-lbl">Live 3D & Study Rooms</div>
              </div>
              <div className="pi-stat-box">
                <div className="pi-stat-val">60 FPS</div>
                <div className="pi-stat-lbl">Crystal WebGL Engine</div>
              </div>
              <div className="pi-stat-box">
                <div className="pi-stat-val">2-Step</div>
                <div className="pi-stat-lbl">EmailJS OTP Verified</div>
              </div>
            </div>
          </motion.div>

          {/* Bottom-Right Editorial & Radar Card Framing the 3D Constellation */}
          <motion.div
            className="pi-hero-right"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
          >
            <div className="pi-side-panel">
              <div className="pi-side-panel-header">
                <span>◆ POPIN SPATIAL NETWORK</span>
                <span style={{ color: '#4ade80' }}>● ONLINE</span>
              </div>
              <p>
                PopIn is your interactive platform to bring bold ideas to life. Whether
                you're syncing with peers between lectures, showcasing Three.js shaders,
                or co-building startups, PopIn provides the tools and community to turn
                your vision into reality.
              </p>
            </div>
          </motion.div>
        </section>

        {/* ==================== 3. INTERACTIVE SPACES DIRECTORY ==================== */}
        <section id="spaces" className="pi-section">
          <div className="pi-section-top">
            <div>
              <h2 className="pi-section-title">Live Campus & Creator Spaces</h2>
              <p className="pi-section-sub">
                Filter by category or search topics to pop into an active session right now.
              </p>
            </div>
            <button type="button" onClick={() => setIsModalOpen(true)} className="pi-btn-white">
              + Create Room
            </button>
          </div>

          {/* Filter Tabs + Search Input */}
          <div className="pi-controls-bar">
            <div className="pi-tabs">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`pi-tab ${activeCategory === cat ? 'active' : ''}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="pi-search-wrap">
              <input
                type="text"
                placeholder="Search spaces, hosts, or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pi-search"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="pi-search-clear"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Spaces Cards Grid */}
          <div className="pi-grid-3">
            {filteredSpaces.length === 0 ? (
              <div
                className="pi-space-card"
                style={{
                  gridColumn: '1 / -1',
                  alignItems: 'center',
                  textAlign: 'center',
                  padding: '40px 24px',
                }}
              >
                <h3>No matching spaces found</h3>
                <p style={{ fontSize: '13px', color: '#c4b5fd', margin: '8px 0 18px' }}>
                  Try clearing your search filter or launch a new room for this topic.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('All Spaces');
                    setSearchQuery('');
                  }}
                  className="pi-btn-white"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              filteredSpaces.map((space) => {
                const isJoined = joinedIds.includes(space.id);
                return (
                  <motion.div
                    key={space.id}
                    layout
                    whileHover={{ y: -5 }}
                    className="pi-space-card"
                  >
                    <div>
                      <div className="pi-card-top">
                        <span className="pi-cat-pill">{space.category}</span>
                        <span className="pi-gap-time">● {space.gapTime}</span>
                      </div>

                      <h3>{space.title}</h3>

                      <div className="pi-host-row">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>
                            Hosted by <strong>{space.host}</strong>
                          </span>
                          {space.verified && (
                            <span
                              title="Verified Creator"
                              style={{ color: '#e879f9', fontWeight: 700 }}
                            >
                              ✓
                            </span>
                          )}
                        </div>
                        {space.isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSpace(space.id, space.title)}
                            className="pi-delete-btn"
                            title="Remove room"
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      <div className="pi-tags-row">
                        {space.tags.map((tag, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleTagClick(tag)}
                            className="pi-tag"
                            title={`Filter by #${tag}`}
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pi-card-footer">
                      <span style={{ fontSize: '12px', color: '#c4b5fd', fontWeight: 600 }}>
                        👥 {space.participants + (isJoined ? 1 : 0)} in room
                      </span>

                      <button
                        type="button"
                        onClick={() => handleToggleJoin(space)}
                        className="pi-join-btn"
                        style={{
                          background: isJoined ? 'rgba(74, 222, 128, 0.18)' : '#ffffff',
                          color: isJoined ? '#4ade80' : '#090214',
                          border: isJoined ? '1px solid rgba(74, 222, 128, 0.45)' : 'none',
                        }}
                      >
                        {isJoined ? '✓ Popped In' : 'Pop In →'}
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </section>

        {/* ==================== 4. PLATFORM ARCHITECTURE ==================== */}
        <section id="architecture" className="pi-section">
          <div className="pi-section-top">
            <div>
              <h2 className="pi-section-title">Engineered for Speed & Clarity</h2>
              <p className="pi-section-sub">
                Built on a modular stack combining React, Three.js, Framer Motion, and real-time 2FA.
              </p>
            </div>
          </div>

          <div className="pi-grid-3">
            {ARCHITECTURE_FEATURES.map((feat, idx) => (
              <motion.div
                key={idx}
                whileHover={{ y: -5 }}
                className="pi-space-card"
              >
                <div>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      color: '#e879f9',
                      letterSpacing: '1px',
                      display: 'block',
                      marginBottom: '12px',
                    }}
                  >
                    {feat.tag}
                  </span>
                  <h3>{feat.title}</h3>
                  <p
                    style={{
                      fontSize: '13px',
                      lineHeight: '1.65',
                      color: 'rgba(255, 255, 255, 0.74)',
                      marginTop: '8px',
                    }}
                  >
                    {feat.desc}
                  </p>
                </div>

                <div className="pi-card-footer" style={{ marginTop: '20px' }}>
                  <span style={{ fontSize: '11.5px', color: '#f0abfc', fontWeight: 600 }}>
                    ⚡ {feat.metric}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      </main>

      {/* ==================== CREATE SPACE MODAL ==================== */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            className="pi-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pi-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsModalOpen(false)}
          >
            <motion.div
              className="pi-modal"
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 id="pi-modal-title" style={{ fontSize: '22px', fontWeight: 800, marginBottom: '6px' }}>
                Launch a PopIn Space
              </h3>
              <p style={{ fontSize: '12.5px', color: '#c4b5fd', marginBottom: '20px' }}>
                Create a live room for peers or creators to drop into.
              </p>

              <form onSubmit={handleCreateSpace} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ fontSize: '12px', color: '#cbd5e1' }}>Space Title</label>
                  <input
                    ref={titleInputRef}
                    type="text"
                    placeholder="e.g., Three.js Portfolio Review"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="pi-input"
                    required
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', color: '#cbd5e1' }}>Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="pi-input"
                  >
                    <option value="3D & WebGL">3D & WebGL</option>
                    <option value="Study Jams">Study Jams</option>
                    <option value="Lounge & Hangout">Lounge & Hangout</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', color: '#cbd5e1' }}>
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="React, Shaders, UI"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    className="pi-input"
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                  <button type="submit" className="pi-btn-white" style={{ flex: 1 }}>
                    Launch Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="pi-logout-btn"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== ACTION FEEDBACK TOAST ==================== */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className="pi-toast"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== 5. FOOTER ==================== */}
      <footer id="footer" className="pi-footer">
        <div className="pi-footer-inner">
          <div className="pi-footer-top">
            <div>
              <div className="pi-brand">
                <span className="pi-brand-dot" />
                <div>
                  Pop<span className="highlight">In</span>
                </div>
              </div>
              <p
                style={{
                  maxWidth: '340px',
                  fontSize: '12px',
                  lineHeight: '1.65',
                  color: 'rgba(255, 255, 255, 0.65)',
                  marginTop: '10px',
                }}
              >
                PopIn is your interactive spatial platform to connect, create, and turn bold
                ideas into reality.
              </p>
            </div>

            <div className="pi-footer-links">
              <div className="pi-footer-col">
                <h4>Platform</h4>
                <a href="#top">Overview</a>
                <a href="#spaces">Live Spaces</a>
                <a href="#architecture">Architecture</a>
              </div>
              <div className="pi-footer-col">
                <h4>Developer</h4>
                <a
                  href="https://github.com/UsmanAli309"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub (@UsmanAli309)
                </a>
                <a
                  href="https://www.instagram.com/usman.ali.609/?hl=en"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Instagram (@usman.ali.609)
                </a>
              </div>
            </div>
          </div>

          <div className="pi-footer-bottom">
            <span>© 2026 PopIn Studio • Crafted by Usman Ali</span>
            <span>Secured with EmailJS 2-Step Verification</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;