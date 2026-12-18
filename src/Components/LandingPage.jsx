import { useState, useMemo, useEffect, useRef, lazy, Suspense } from 'react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
  useMotionTemplate,
} from 'framer-motion';

const Canvas3D = lazy(() => import('./Canvas3D'));

const CONTACT_EMAIL = 'usmanjamshed111@gmail.com';
const CONTACT_TOPICS = ['Collaboration', '3D & WebGL', 'Bug Report', 'General Inquiry'];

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
    avatars: ['UA', 'SK', 'ZM'],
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
    avatars: ['AK', 'BR', 'HR'],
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
    avatars: ['ZM', 'ST', 'FA'],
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
    avatars: ['ST', 'UA', 'MK'],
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
    avatars: ['BR', 'HS', 'NL'],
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
    avatars: ['HS', 'AR', 'TK'],
  },
];

const CATEGORIES = ['All Spaces', '3D & WebGL', 'Study Jams', 'Lounge & Hangout'];

const STATUS_MODES = [
  { label: 'Available to Pop In', short: 'Available', color: '#4ade80' },
  { label: 'In a Study Jam', short: 'Study Jam', color: '#c084fc' },
  { label: 'Deep Focus Mode', short: 'Deep Focus', color: '#f472b6' },
];

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #d946ef, #7e22ce)',
  'linear-gradient(135deg, #ec4899, #9333ea)',
  'linear-gradient(135deg, #4ade80, #0d9488)',
  'linear-gradient(135deg, #8b5cf6, #3b82f6)',
];

/* ==================== SAFE STORAGE HELPERS ==================== */
const sanitizeSpaces = (list) => {
  if (!Array.isArray(list)) return null;
  const cleaned = list
    .filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.category === 'string' &&
        typeof item.host === 'string'
    )
    .map((item) => ({
      ...item,
      participants: Number.isFinite(Number(item.participants))
        ? Math.max(0, Math.floor(Number(item.participants)))
        : 0,
      tags: Array.isArray(item.tags)
        ? item.tags.filter((t) => typeof t === 'string').slice(0, 4)
        : ['Live Space'],
      gapTime: typeof item.gapTime === 'string' ? item.gapTime : 'Live Now',
      accent: typeof item.accent === 'string' ? item.accent : '#d946ef',
      avatars: Array.isArray(item.avatars)
        ? item.avatars.filter((a) => typeof a === 'string').slice(0, 3)
        : [item.host.slice(0, 2).toUpperCase() || 'PI'],
    }));
  return cleaned;
};

const loadStoredSpaces = () => {
  try {
    const raw = localStorage.getItem('popin_spaces');
    if (raw === null) return INITIAL_SPACES;
    const cleaned = sanitizeSpaces(JSON.parse(raw));
    return cleaned && cleaned.length > 0 ? cleaned : INITIAL_SPACES;
  } catch {
    return INITIAL_SPACES;
  }
};

const loadStoredJoinedIds = () => {
  try {
    const raw = localStorage.getItem('popin_joined_ids');
    if (raw === null) return ['sp-1'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id) => typeof id === 'string')
      : ['sp-1'];
  } catch {
    return ['sp-1'];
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

const copyToClipboard = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  return ok;
};

/* ==================== INLINE SVG ICONS ==================== */
const IconCube = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" />
    <path d="M3 7l9 5 9-5" />
    <path d="M12 22V12" />
  </svg>
);

const IconPulse = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
  </svg>
);

const IconShield = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

const IconMail = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="M22 6l-10 7L2 6" />
  </svg>
);

const IconCopy = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" />
    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
  </svg>
);

const IconCheck = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

const IconSend = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 2L11 13" />
    <path d="M22 2l-7 20-4-9-9-4 20-7z" />
  </svg>
);

const IconExternal = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
    <path d="M15 3h6v6" />
    <path d="M10 14L21 3" />
  </svg>
);

/* ==================== OVERLAPPING AVATAR STACK ==================== */
const AvatarStack = ({ avatars, total }) => {
  const shown = avatars.slice(0, 3);
  const overflow = Math.max(0, total - shown.length);

  return (
    <div className="pi-avatar-stack" aria-label={`${total} participants in room`}>
      <div className="pi-avatar-stack-rings">
        {shown.map((initials, idx) => (
          <span
            key={`${initials}-${idx}`}
            className="pi-mini-avatar"
            style={{
              background: AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length],
              marginLeft: idx === 0 ? 0 : '-8px',
              zIndex: 4 - idx,
            }}
          >
            {initials.slice(0, 2).toUpperCase()}
          </span>
        ))}
      </div>
      <span className="pi-avatar-count">
        {overflow > 0 ? `+${overflow} live` : `${total} live`}
      </span>
    </div>
  );
};

/* ==================== ULTRA-SMOOTH 3D SCROLL SECTION ==================== */
const Scroll3DSection = ({ id, className, children }) => {
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 55,
    damping: 20,
    mass: 0.6,
    restDelta: 0.0005,
  });

  const rotateX = useTransform(smoothProgress, [0, 0.28, 0.72, 1], [15, 0, 0, -13]);
  const rotateY = useTransform(smoothProgress, [0, 0.5, 1], [-2.5, 0, 2.5]);
  const y = useTransform(smoothProgress, [0, 0.28, 0.72, 1], [68, 0, 0, -48]);
  const scale = useTransform(smoothProgress, [0, 0.26, 0.74, 1], [0.92, 1, 1, 0.94]);
  const opacity = useTransform(smoothProgress, [0, 0.17, 0.85, 1], [0.28, 1, 1, 0.34]);

  return (
    <section
      id={id}
      ref={sectionRef}
      className={className}
      style={{ perspective: '1400px' }}
    >
      <motion.div
        style={{
          rotateX,
          rotateY,
          y,
          scale,
          opacity,
          transformStyle: 'preserve-3d',
          willChange: 'transform, opacity',
        }}
      >
        {children}
      </motion.div>
    </section>
  );
};

/* ==================== DEEP 3D TILT CARD WITH SPECULAR GLARE ==================== */
const Tilt3DCard = ({
  className,
  wrapperClassName = '',
  children,
  glareColor = 'rgba(232, 121, 249, 0.22)',
  wrapperStyle,
}) => {
  const cardRef = useRef(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacity = useMotionValue(0);

  const springConfig = { stiffness: 150, damping: 20, mass: 0.5 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [11, -11]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-11, 11]), springConfig);
  const smoothGlareX = useSpring(glareX, { stiffness: 180, damping: 25 });
  const smoothGlareY = useSpring(glareY, { stiffness: 180, damping: 25 });
  const smoothGlareOpacity = useSpring(glareOpacity, { stiffness: 180, damping: 25 });

  const glareBackground = useMotionTemplate`radial-gradient(circle at ${smoothGlareX}% ${smoothGlareY}%, ${glareColor}, rgba(168, 85, 247, 0.05) 42%, transparent 72%)`;

  const handleMouseMove = (e) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;
    mouseX.set(xPct - 0.5);
    mouseY.set(yPct - 0.5);
    glareX.set(xPct * 100);
    glareY.set(yPct * 100);
    glareOpacity.set(1);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    glareOpacity.set(0);
  };

  return (
    <div
      className={wrapperClassName}
      style={{ perspective: '1100px', height: '100%', minWidth: 0, ...wrapperStyle }}
    >
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        whileHover={{ y: -7, scale: 1.015 }}
        transition={{ type: 'spring', stiffness: 180, damping: 20 }}
        className={className}
        style={{
          position: 'relative',
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
          willChange: 'transform',
        }}
      >
        <motion.div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            background: glareBackground,
            opacity: smoothGlareOpacity,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
        {children}
      </motion.div>
    </div>
  );
};

/* ==================== MAIN LANDING PAGE ==================== */
const LandingPage = ({ user, onLogout, onOpenLogin }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All Spaces');
  const [sortBy, setSortBy] = useState('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusIndex, setStatusIndex] = useState(loadStoredStatus);
  const [joinedIds, setJoinedIds] = useState(loadStoredJoinedIds);
  const [spaces, setSpaces] = useState(loadStoredSpaces);
  const [activeRoomId, setActiveRoomId] = useState(() => {
    const initialJoined = loadStoredJoinedIds();
    return initialJoined[0] || null;
  });
  const [dockDismissed, setDockDismissed] = useState(false);
  const [toast, setToast] = useState(null);

  // Create Space Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('3D & WebGL');
  const [newTags, setNewTags] = useState('');

  // Contact Us State
  const [contactTopic, setContactTopic] = useState('Collaboration');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [emailCopied, setEmailCopied] = useState(false);
  const [draftCopied, setDraftCopied] = useState(false);
  const [submittedDraft, setSubmittedDraft] = useState(null);

  const heroRef = useRef(null);
  const titleInputRef = useRef(null);
  const toastTimerRef = useRef(null);
  const copyTimerRef = useRef(null);

  // Ambient cursor spotlight (GPU-only, zero React re-renders)
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(25);
  const smoothSpotX = useSpring(spotX, { stiffness: 70, damping: 24 });
  const smoothSpotY = useSpring(spotY, { stiffness: 70, damping: 24 });
  const ambientSpotlight = useMotionTemplate`radial-gradient(640px circle at ${smoothSpotX}% ${smoothSpotY}%, rgba(217, 70, 239, 0.14), rgba(88, 28, 135, 0.05) 45%, transparent 75%)`;

  useEffect(() => {
    const handlePointer = (e) => {
      spotX.set((e.clientX / window.innerWidth) * 100);
      spotY.set((e.clientY / window.innerHeight) * 100);
    };
    window.addEventListener('pointermove', handlePointer, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointer);
  }, [spotX, spotY]);

  // Global smooth scroll progress bar
  const { scrollYProgress: pageScroll } = useScroll();
  const smoothPageScroll = useSpring(pageScroll, {
    stiffness: 80,
    damping: 24,
    restDelta: 0.0005,
  });

  // Silky 3D split-depth scroll parallax for Hero section
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const smoothHero = useSpring(heroScroll, {
    stiffness: 55,
    damping: 20,
    mass: 0.6,
    restDelta: 0.0005,
  });
  const heroRotateX = useTransform(smoothHero, [0, 1], [0, -14]);
  const heroLeftY = useTransform(smoothHero, [0, 1], [0, -68]);
  const heroRightY = useTransform(smoothHero, [0, 1], [0, -110]);
  const heroScale = useTransform(smoothHero, [0, 1], [1, 0.92]);
  const heroOpacity = useTransform(smoothHero, [0, 0.85, 1], [1, 0.86, 0.22]);

  const showToast = (message) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2700);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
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

  const isLoggedIn = Boolean(user);
  const displayName = user?.name || user?.email?.split('@')[0] || 'Guest';
  const currentStatus = STATUS_MODES[statusIndex];

  const totalLivePeople = useMemo(() => {
    return spaces.reduce(
      (sum, space) => sum + space.participants + (joinedIds.includes(space.id) ? 1 : 0),
      0
    );
  }, [spaces, joinedIds]);

  const featuredSpace = useMemo(() => {
    return [...spaces].sort((a, b) => b.participants - a.participants)[0] || null;
  }, [spaces]);

  const activeRoom = useMemo(() => {
    if (dockDismissed) return null;
    if (activeRoomId && joinedIds.includes(activeRoomId)) {
      return spaces.find((s) => s.id === activeRoomId) || null;
    }
    const fallback = spaces.find((s) => joinedIds.includes(s.id));
    return fallback || null;
  }, [spaces, joinedIds, activeRoomId, dockDismissed]);

  const filteredSpaces = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = spaces.filter((space) => {
      const matchesCategory =
        activeCategory === 'All Spaces' || space.category === activeCategory;
      const matchesSearch =
        !query ||
        space.title.toLowerCase().includes(query) ||
        space.host.toLowerCase().includes(query) ||
        space.tags.some((t) => t.toLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });

    if (sortBy === 'active') {
      return [...list].sort((a, b) => b.participants - a.participants);
    }
    return [...list].reverse();
  }, [spaces, activeCategory, searchQuery, sortBy]);

  const handleCycleStatus = () => {
    const nextIndex = (statusIndex + 1) % STATUS_MODES.length;
    setStatusIndex(nextIndex);
    showToast(`Status set to ${STATUS_MODES[nextIndex].label}`);
  };

  const handleToggleJoin = (space) => {
    const alreadyJoined = joinedIds.includes(space.id);
    if (alreadyJoined) {
      const remaining = joinedIds.filter((item) => item !== space.id);
      setJoinedIds(remaining);
      if (activeRoomId === space.id) {
        setActiveRoomId(remaining[0] || null);
      }
      showToast(`Left "${space.title}"`);
    } else {
      setJoinedIds((prev) => [space.id, ...prev]);
      setActiveRoomId(space.id);
      setDockDismissed(false);
      showToast(`Popped into "${space.title}"`);
    }
  };

  const handleTagClick = (tag) => {
    setActiveCategory('All Spaces');
    setSearchQuery(tag);
    document.getElementById('spaces')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCreateSpace = (e) => {
    e.preventDefault();
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) return;

    const initials =
      displayName
        .split(' ')
        .filter(Boolean)
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'PI';

    const created = {
      id: getNextSpaceId(spaces),
      title: cleanTitle,
      category: newCategory,
      host: displayName,
      verified: true,
      participants: 0,
      gapTime: 'Just Launched • 60m left',
      tags: newTags
        ? newTags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 3)
        : ['Live Space', 'PopIn'],
      accent: '#d946ef',
      avatars: [initials],
      isCustom: true,
    };

    setSpaces((prev) => [created, ...prev]);
    setJoinedIds((prev) => [created.id, ...prev]);
    setActiveRoomId(created.id);
    setDockDismissed(false);
    setActiveCategory('All Spaces');
    setSortBy('newest');
    setSearchQuery('');
    setNewTitle('');
    setNewTags('');
    setIsModalOpen(false);
    showToast(`Launched "${cleanTitle}"`);
  };

  const handleDeleteSpace = (id, title) => {
    setSpaces((prev) => prev.filter((s) => s.id !== id));
    const remaining = joinedIds.filter((item) => item !== id);
    setJoinedIds(remaining);
    if (activeRoomId === id) {
      setActiveRoomId(remaining[0] || null);
    }
    showToast(`Removed "${title}"`);
  };

  const handleCopyEmail = async () => {
    try {
      await copyToClipboard(CONTACT_EMAIL);
      setEmailCopied(true);
      showToast(`Copied ${CONTACT_EMAIL}`);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setEmailCopied(false), 2200);
    } catch {
      showToast(`Email: ${CONTACT_EMAIL}`);
    }
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    const cleanName = contactName.trim();
    const cleanEmail = contactEmail.trim();
    const cleanMsg = contactMessage.trim();
    if (!cleanName || !cleanEmail || !cleanMsg) return;

    const subjectText = `[PopIn • ${contactTopic}] Inquiry from ${cleanName}`;
    const bodyText = `Name: ${cleanName}\nReply-To: ${cleanEmail}\nTopic: ${contactTopic}\n\n${cleanMsg}`;

    const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
      subjectText
    )}&body=${encodeURIComponent(bodyText)}`;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      CONTACT_EMAIL
    )}&su=${encodeURIComponent(subjectText)}&body=${encodeURIComponent(bodyText)}`;

    setSubmittedDraft({
      name: cleanName,
      topic: contactTopic,
      subjectText,
      bodyText,
      mailtoUrl,
      gmailUrl,
    });
    setDraftCopied(false);
    setContactName('');
    setContactEmail('');
    setContactMessage('');
    showToast('Draft ready — choose your email client to send');
  };

  const handleCopyDraft = async () => {
    if (!submittedDraft) return;
    try {
      await copyToClipboard(
        `To: ${CONTACT_EMAIL}\nSubject: ${submittedDraft.subjectText}\n\n${submittedDraft.bodyText}`
      );
      setDraftCopied(true);
      showToast('Message draft copied to clipboard');
      setTimeout(() => setDraftCopied(false), 2200);
    } catch {
      showToast('Unable to copy draft');
    }
  };

  return (
    <div className="pi-home">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&family=Space+Grotesk:wght@600;700&display=swap');

        html {
          scroll-behavior: smooth;
        }

        .pi-home {
          position: relative;
          width: 100%;
          min-height: 100vh;
          background: radial-gradient(circle at 55% 18%, #2a0a4a 0%, #120424 44%, #06020c 100%);
          color: #ffffff;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          display: flex;
          flex-direction: column;
          overflow-x: clip;
        }

        .pi-home h1,
        .pi-home h2,
        .pi-home h3,
        .pi-brand {
          font-family: 'Space Grotesk', 'Inter', sans-serif;
        }

        .pi-mono {
          font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
        }

        /* Ambient Spotlight + Studio Film Grain */
        .pi-ambient-spot {
          position: fixed;
          inset: 0;
          z-index: 1;
          pointer-events: none;
        }

        .pi-film-grain {
          position: fixed;
          inset: 0;
          z-index: 2;
          width: 100%;
          height: 100%;
          opacity: 0.032;
          pointer-events: none;
        }

        .top-glow-bar {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #581c87, #d946ef, #a855f7, #581c87);
          z-index: 70;
        }

        .scroll-progress-bar {
          position: fixed;
          top: 3px;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, #e879f9, #4ade80, #d946ef);
          transform-origin: 0% 50%;
          z-index: 70;
          box-shadow: 0 0 12px rgba(217, 70, 239, 0.85);
        }

        /* Pulsing Sonar Live Indicator */
        .pi-sonar {
          position: relative;
          display: inline-block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        .pi-sonar::after {
          content: '';
          position: absolute;
          inset: -3px;
          border-radius: 50%;
          border: 1.5px solid currentColor;
          animation: piPulse 2s cubic-bezier(0.24, 0, 0.38, 1) infinite;
        }

        @keyframes piPulse {
          0% { transform: scale(0.75); opacity: 0.9; }
          70% { transform: scale(2); opacity: 0; }
          100% { transform: scale(2); opacity: 0; }
        }

        /* Live Audio Wave Bars for Active Dock */
        .pi-wave {
          display: inline-flex;
          align-items: flex-end;
          gap: 2.5px;
          height: 14px;
        }

        .pi-wave span {
          width: 2.5px;
          border-radius: 2px;
          background: #4ade80;
          animation: piWave 1.1s ease-in-out infinite;
        }

        .pi-wave span:nth-child(2) { animation-delay: 0.18s; }
        .pi-wave span:nth-child(3) { animation-delay: 0.36s; }
        .pi-wave span:nth-child(4) { animation-delay: 0.52s; }

        @keyframes piWave {
          0%, 100% { height: 4px; opacity: 0.55; }
          50% { height: 14px; opacity: 1; }
        }

        /* 3D Depth Layers Inside Cards */
        .pi-z-low { position: relative; z-index: 1; transform: translateZ(16px); }
        .pi-z-mid { position: relative; z-index: 2; transform: translateZ(30px); }
        .pi-z-high { position: relative; z-index: 3; transform: translateZ(44px); }

        /* ==================== 1. FLOATING PILL NAVBAR ==================== */
        .pi-header-outer {
          position: sticky;
          top: 14px;
          z-index: 60;
          padding: 0 28px;
          display: flex;
          justify-content: center;
          pointer-events: none;
        }

        .pi-header {
          pointer-events: auto;
          width: 100%;
          max-width: 1240px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 22px;
          border-radius: 16px;
          background: rgba(10, 3, 20, 0.72);
          -webkit-backdrop-filter: blur(22px);
          backdrop-filter: blur(22px);
          border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow: 0 18px 42px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.08);
        }

        .pi-header-left {
          display: flex;
          align-items: center;
          gap: 32px;
        }

        .pi-brand {
          font-size: 20px;
          font-weight: 700;
          letter-spacing: -0.3px;
          display: flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: #ffffff;
        }

        .pi-brand span.highlight { color: #e879f9; }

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
          gap: 6px;
        }

        .pi-nav a {
          color: rgba(255, 255, 255, 0.72);
          text-decoration: none;
          font-size: 13px;
          font-weight: 500;
          padding: 7px 12px;
          border-radius: 8px;
          transition: color 0.2s, background 0.2s;
        }

        .pi-nav a:hover {
          color: #ffffff;
          background: rgba(255, 255, 255, 0.07);
        }

        .pi-header-right {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .pi-status-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 12px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.14);
          font-size: 11.5px;
          font-weight: 500;
          color: #e2e8f0;
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
        }

        .pi-status-pill:hover {
          border-color: rgba(217, 70, 239, 0.5);
          background: rgba(88, 28, 135, 0.28);
        }

        .pi-user-chip {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 4px 12px 4px 5px;
          border-radius: 999px;
          background: rgba(88, 28, 135, 0.34);
          border: 1px solid rgba(216, 180, 254, 0.26);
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
          background: rgba(255, 255, 255, 0.04);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.28);
          border-radius: 9px;
          padding: 7px 14px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .pi-logout-btn:hover {
          background: #ffffff;
          color: #090214;
          border-color: #ffffff;
        }

        .pi-mobile-toggle {
          display: none;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.25);
          color: #fff;
          border-radius: 8px;
          padding: 6px 11px;
          font-size: 14px;
          cursor: pointer;
        }

        /* ==================== 2. MAIN CONTAINER ==================== */
        .pi-main {
          position: relative;
          z-index: 10;
          flex: 1;
          max-width: 1240px;
          width: 100%;
          margin: 0 auto;
          padding: 36px 28px 130px;
          scroll-margin-top: 96px;
        }

        /* HERO SECTION */
        .pi-hero-wrap { perspective: 1400px; }

        .pi-hero {
          min-height: 72vh;
          display: grid;
          grid-template-columns: 1.16fr 0.84fr;
          align-items: center;
          gap: 44px;
          padding: 28px 0 44px;
          transform-style: preserve-3d;
        }

        .pi-badge {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 6px 14px;
          border-radius: 999px;
          border: 1px solid rgba(217, 70, 239, 0.45);
          background: rgba(88, 28, 135, 0.34);
          -webkit-backdrop-filter: blur(10px);
          backdrop-filter: blur(10px);
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.6px;
          text-transform: uppercase;
          color: #f0abfc;
          margin-bottom: 22px;
        }

        .pi-hero-title {
          font-size: 58px;
          font-weight: 700;
          line-height: 1.05;
          letter-spacing: -1.8px;
          margin-bottom: 20px;
          text-shadow: 0 12px 32px rgba(0, 0, 0, 0.6);
        }

        .pi-hero-title span {
          background: linear-gradient(95deg, #ffffff 0%, #f0abfc 50%, #d946ef 100%);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .pi-hero-sub {
          font-size: 15.5px;
          line-height: 1.72;
          color: rgba(255, 255, 255, 0.8);
          max-width: 530px;
          margin-bottom: 30px;
          text-shadow: 0 2px 14px rgba(0, 0, 0, 0.85);
        }

        .pi-hero-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 40px;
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
          box-shadow: 0 10px 28px rgba(255, 255, 255, 0.2);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          text-decoration: none;
        }

        .pi-btn-glass {
          padding: 13px 24px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.34);
          background: rgba(15, 4, 30, 0.56);
          -webkit-backdrop-filter: blur(12px);
          backdrop-filter: blur(12px);
          color: #ffffff;
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: border-color 0.2s, background 0.2s;
        }

        .pi-btn-glass:hover {
          border-color: rgba(217, 70, 239, 0.65);
          background: rgba(88, 28, 135, 0.3);
        }

        /* Hero Telemetry Row */
        .pi-stats-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 14px;
          max-width: 520px;
        }

        .pi-stat-box {
          padding: 14px 16px;
          border-radius: 13px;
          background: rgba(15, 4, 30, 0.52);
          -webkit-backdrop-filter: blur(14px);
          backdrop-filter: blur(14px);
          border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow: 0 14px 32px rgba(0, 0, 0, 0.42);
          transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s;
        }

        .pi-stat-box:hover {
          transform: translateY(-5px);
          border-color: rgba(217, 70, 239, 0.55);
        }

        .pi-stat-val {
          font-size: 20px;
          font-weight: 700;
          color: #ffffff;
        }

        .pi-stat-lbl {
          font-size: 10.5px;
          color: #c4b5fd;
          margin-top: 3px;
          text-transform: uppercase;
          letter-spacing: 0.4px;
        }

        /* Right Hero Column: Live Hub Card */
        .pi-hero-right {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: flex-end;
        }

        .pi-hub-card {
          width: 100%;
          max-width: 390px;
          padding: 24px;
          border-radius: 20px;
          background: rgba(12, 4, 26, 0.68);
          -webkit-backdrop-filter: blur(20px);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow: 0 30px 70px rgba(0, 0, 0, 0.72), 0 0 36px rgba(217, 70, 239, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.16);
        }

        .pi-hub-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 10.5px;
          font-weight: 700;
          color: #e879f9;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          margin-bottom: 16px;
        }

        .pi-hub-metric-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-bottom: 16px;
        }

        .pi-hub-metric {
          padding: 12px 14px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .pi-hub-metric-val {
          font-size: 22px;
          font-weight: 700;
          color: #ffffff;
        }

        .pi-hub-metric-lbl {
          font-size: 10.5px;
          color: rgba(255, 255, 255, 0.6);
          margin-top: 2px;
        }

        .pi-hub-featured {
          padding: 14px;
          border-radius: 14px;
          background: linear-gradient(135deg, rgba(217, 70, 239, 0.14), rgba(88, 28, 135, 0.25));
          border: 1px solid rgba(217, 70, 239, 0.32);
          margin-bottom: 14px;
        }

        .pi-hub-desc {
          font-size: 12px;
          line-height: 1.65;
          color: rgba(255, 255, 255, 0.72);
        }

        /* ==================== SECTION HEADER ==================== */
        .pi-section {
          margin-top: 108px;
          scroll-margin-top: 102px;
        }

        .pi-section-kicker {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1.1px;
          text-transform: uppercase;
          color: #e879f9;
          margin-bottom: 8px;
          display: inline-block;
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
          font-size: 36px;
          font-weight: 700;
          letter-spacing: -1px;
          line-height: 1.1;
          text-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
        }

        .pi-section-sub {
          font-size: 14px;
          color: rgba(196, 181, 253, 0.85);
          margin-top: 8px;
          max-width: 560px;
        }

        /* ==================== 3. LIVE SPACES ==================== */
        .pi-controls-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 26px;
          padding: 10px 14px;
          border-radius: 15px;
          background: rgba(12, 4, 26, 0.6);
          -webkit-backdrop-filter: blur(16px);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow: 0 18px 36px rgba(0, 0, 0, 0.44);
        }

        .pi-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
        }

        .pi-tab {
          position: relative;
          padding: 8px 14px;
          border-radius: 9px;
          font-size: 12px;
          font-weight: 600;
          border: none;
          background: transparent;
          color: rgba(255, 255, 255, 0.68);
          cursor: pointer;
          transition: color 0.2s;
        }

        .pi-tab:hover { color: #ffffff; }
        .pi-tab.active { color: #090214; }

        .pi-tab-pill {
          position: absolute;
          inset: 0;
          border-radius: 9px;
          background: #ffffff;
          z-index: 0;
        }

        .pi-tab span {
          position: relative;
          z-index: 1;
        }

        .pi-controls-right {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .pi-sort-select {
          padding: 8px 12px;
          border-radius: 9px;
          border: 1px solid rgba(255, 255, 255, 0.2);
          background: rgba(6, 2, 12, 0.72);
          color: #e2e8f0;
          font-size: 12px;
          outline: none;
          cursor: pointer;
        }

        .pi-sort-select option {
          background: #120424;
          color: #ffffff;
        }

        .pi-search-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .pi-search {
          min-width: 220px;
          padding: 8px 32px 8px 13px;
          border-radius: 9px;
          border: 1px solid rgba(255, 255, 255, 0.22);
          background: rgba(6, 2, 12, 0.72);
          color: #ffffff;
          font-size: 12.5px;
          outline: none;
          transition: border-color 0.2s;
        }

        .pi-search:focus { border-color: #d946ef; }

        .pi-search-clear {
          position: absolute;
          right: 8px;
          background: transparent;
          border: none;
          color: rgba(255, 255, 255, 0.55);
          font-size: 12px;
          cursor: pointer;
          padding: 2px 5px;
        }

        .pi-grid-3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 24px;
        }

        .pi-space-card {
          height: 100%;
          background: rgba(14, 4, 28, 0.66);
          -webkit-backdrop-filter: blur(18px);
          backdrop-filter: blur(18px);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 20px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          box-shadow: 0 20px 44px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.12);
          transition: border-color 0.25s, box-shadow 0.25s;
        }

        .pi-space-card:hover {
          border-color: rgba(217, 70, 239, 0.72);
          box-shadow: 0 28px 64px rgba(88, 28, 135, 0.5), 0 0 32px rgba(217, 70, 239, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.22);
        }

        .pi-card-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          margin-bottom: 14px;
        }

        .pi-cat-pill {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.7px;
          padding: 4px 10px;
          border-radius: 999px;
          background: rgba(217, 70, 239, 0.16);
          color: #f0abfc;
          border: 1px solid rgba(217, 70, 239, 0.34);
        }

        .pi-gap-time {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 10.5px;
          color: #4ade80;
          font-weight: 600;
        }

        .pi-space-card h3 {
          font-size: 19px;
          font-weight: 700;
          line-height: 1.3;
          margin-bottom: 10px;
        }

        .pi-host-row {
          font-size: 12px;
          color: rgba(255, 255, 255, 0.7);
          margin-bottom: 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }

        .pi-delete-btn {
          background: transparent;
          border: none;
          color: rgba(248, 113, 113, 0.85);
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          padding: 3px 7px;
          border-radius: 5px;
          transition: background 0.2s, color 0.2s;
        }

        .pi-delete-btn:hover {
          color: #fecaca;
          background: rgba(248, 113, 113, 0.14);
        }

        .pi-tags-row {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 20px;
        }

        .pi-tag {
          font-size: 10.5px;
          padding: 4px 9px;
          border-radius: 6px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          background: rgba(255, 255, 255, 0.05);
          color: #cbd5e1;
          cursor: pointer;
          transition: background 0.2s, color 0.2s, border-color 0.2s;
        }

        .pi-tag:hover {
          background: rgba(217, 70, 239, 0.2);
          border-color: rgba(217, 70, 239, 0.4);
          color: #f5d0fe;
        }

        .pi-card-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding-top: 15px;
          border-top: 1px solid rgba(255, 255, 255, 0.09);
        }

        .pi-avatar-stack {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .pi-avatar-stack-rings {
          display: inline-flex;
          align-items: center;
        }

        .pi-mini-avatar {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          border: 2px solid #120424;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 9px;
          font-weight: 800;
          color: #ffffff;
        }

        .pi-avatar-count {
          font-size: 11.5px;
          color: #c4b5fd;
          font-weight: 600;
        }

        .pi-join-btn {
          padding: 8px 15px;
          border-radius: 9px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          border: none;
          transition: transform 0.18s, box-shadow 0.2s;
        }

        .pi-join-btn:hover { transform: translateY(-1px); }

        /* ==================== 4. BENTO ARCHITECTURE GRID ==================== */
        .pi-bento-grid {
          display: grid;
          grid-template-columns: repeat(12, 1fr);
          gap: 24px;
        }

        .pi-bento-wide { grid-column: span 12; }
        .pi-bento-half { grid-column: span 6; }

        .pi-bento-hero-inner {
          display: grid;
          grid-template-columns: 1.25fr 0.75fr;
          gap: 32px;
          align-items: center;
          transform-style: preserve-3d;
        }

        .pi-icon-badge {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 16px;
          background: rgba(217, 70, 239, 0.16);
          border: 1px solid rgba(217, 70, 239, 0.4);
          color: #f0abfc;
        }

        .pi-icon-badge.emerald {
          background: rgba(74, 222, 128, 0.14);
          border-color: rgba(74, 222, 128, 0.38);
          color: #4ade80;
        }

        .pi-icon-badge.violet {
          background: rgba(168, 85, 247, 0.18);
          border-color: rgba(168, 85, 247, 0.45);
          color: #d8b4fe;
        }

        .pi-telemetry-panel {
          padding: 18px;
          border-radius: 15px;
          background: rgba(6, 2, 12, 0.64);
          border: 1px solid rgba(255, 255, 255, 0.1);
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .pi-tel-row {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .pi-tel-label {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: rgba(255, 255, 255, 0.72);
        }

        .pi-tel-track {
          height: 6px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.08);
          overflow: hidden;
        }

        .pi-tel-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #a855f7, #e879f9);
        }

        /* ==================== 5. ELEVATED CONTACT US ==================== */
        .pi-contact-grid {
          display: grid;
          grid-template-columns: 0.92fr 1.08fr;
          gap: 24px;
          align-items: stretch;
        }

        .pi-contact-left-inner {
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 22px;
          transform-style: preserve-3d;
        }

        .pi-topic-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
        }

        .pi-topic-pill {
          padding: 7px 13px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 600;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.16);
          color: rgba(255, 255, 255, 0.78);
          cursor: pointer;
          transition: all 0.2s;
        }

        .pi-topic-pill:hover {
          border-color: rgba(217, 70, 239, 0.6);
          color: #ffffff;
        }

        .pi-topic-pill.active {
          background: rgba(217, 70, 239, 0.22);
          border-color: #e879f9;
          color: #ffffff;
          box-shadow: 0 0 18px rgba(217, 70, 239, 0.25);
        }

        .pi-email-card {
          padding: 16px;
          border-radius: 14px;
          background: rgba(6, 2, 12, 0.7);
          border: 1px solid rgba(217, 70, 239, 0.34);
        }

        .pi-email-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-top: 8px;
          flex-wrap: wrap;
        }

        .pi-email-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #f0abfc;
          font-size: 13px;
          font-weight: 600;
          text-decoration: none;
          word-break: break-all;
        }

        .pi-email-link:hover { color: #ffffff; }

        .pi-copy-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 8px;
          font-size: 11.5px;
          font-weight: 600;
          border: 1px solid rgba(255, 255, 255, 0.24);
          background: rgba(255, 255, 255, 0.06);
          color: #ffffff;
          cursor: pointer;
          transition: all 0.2s;
        }

        .pi-copy-btn.copied {
          background: rgba(74, 222, 128, 0.16);
          border-color: rgba(74, 222, 128, 0.5);
          color: #4ade80;
        }

        .pi-contact-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          font-size: 11.5px;
          color: rgba(255, 255, 255, 0.65);
          padding-top: 14px;
          border-top: 1px solid rgba(255, 255, 255, 0.09);
        }

        .pi-terminal-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 14px;
          margin-bottom: 18px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.09);
        }

        .pi-terminal-dots {
          display: flex;
          gap: 6px;
        }

        .pi-terminal-dots span {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          opacity: 0.8;
        }

        .pi-form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
        }

        .pi-field-label {
          display: flex;
          justify-content: space-between;
          font-size: 11.5px;
          color: #cbd5e1;
          font-weight: 500;
        }

        .pi-input,
        .pi-textarea {
          width: 100%;
          padding: 11px 14px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.22);
          background: rgba(6, 2, 12, 0.72);
          color: #ffffff;
          font-size: 13px;
          font-family: inherit;
          outline: none;
          margin-top: 6px;
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .pi-textarea {
          min-height: 122px;
          resize: vertical;
        }

        .pi-input:focus,
        .pi-textarea:focus {
          border-color: #d946ef;
          box-shadow: 0 0 0 3px rgba(217, 70, 239, 0.16);
        }

        .pi-input option {
          background: #120424;
          color: #ffffff;
        }

        .pi-draft-confirm {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: flex-start;
          gap: 14px;
          padding: 14px 4px;
          min-height: 290px;
          transform-style: preserve-3d;
        }

        .pi-draft-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          width: 100%;
          margin-top: 6px;
        }

        /* ==================== 6. FLOATING ACTIVE ROOM DOCK ==================== */
        .pi-dock {
          position: fixed;
          bottom: 20px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 65;
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 10px 14px 10px 18px;
          border-radius: 999px;
          background: rgba(12, 4, 26, 0.88);
          -webkit-backdrop-filter: blur(22px);
          backdrop-filter: blur(22px);
          border: 1px solid rgba(74, 222, 128, 0.36);
          box-shadow: 0 18px 46px rgba(0, 0, 0, 0.72), 0 0 26px rgba(74, 222, 128, 0.14);
          max-width: calc(100vw - 32px);
        }

        .pi-dock-info {
          display: flex;
          flex-direction: column;
          min-width: 0;
        }

        .pi-dock-title {
          font-size: 12.5px;
          font-weight: 700;
          color: #ffffff;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 220px;
        }

        .pi-dock-meta {
          font-size: 10.5px;
          color: #4ade80;
        }

        .pi-dock-leave {
          padding: 6px 13px;
          border-radius: 999px;
          border: 1px solid rgba(248, 113, 113, 0.4);
          background: rgba(248, 113, 113, 0.12);
          color: #fca5a5;
          font-size: 11.5px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
        }

        .pi-dock-leave:hover {
          background: rgba(248, 113, 113, 0.25);
          color: #ffffff;
        }

        .pi-dock-close {
          background: transparent;
          border: none;
          color: rgba(255, 255, 255, 0.5);
          cursor: pointer;
          padding: 4px;
          font-size: 12px;
        }

        .pi-dock-close:hover { color: #ffffff; }

        /* ==================== 7. MODAL & TOAST ==================== */
        .pi-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 100;
          background: rgba(4, 1, 10, 0.8);
          -webkit-backdrop-filter: blur(12px);
          backdrop-filter: blur(12px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .pi-modal {
          width: 100%;
          max-width: 440px;
          background: #120424;
          border: 1px solid rgba(217, 70, 239, 0.45);
          border-radius: 20px;
          padding: 28px;
          box-shadow: 0 28px 68px rgba(0, 0, 0, 0.88);
        }

        .pi-toast {
          position: fixed;
          top: 86px;
          right: 28px;
          z-index: 110;
          padding: 11px 18px;
          border-radius: 12px;
          background: rgba(16, 4, 34, 0.94);
          -webkit-backdrop-filter: blur(16px);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(217, 70, 239, 0.55);
          color: #f5d0fe;
          font-size: 12.5px;
          font-weight: 600;
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.65);
          pointer-events: none;
        }

        /* ==================== 8. FOOTER ==================== */
        .pi-footer {
          position: relative;
          z-index: 10;
          background: rgba(6, 2, 12, 0.9);
          -webkit-backdrop-filter: blur(18px);
          backdrop-filter: blur(18px);
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          padding: 48px 28px 104px;
        }

        .pi-footer-inner {
          max-width: 1240px;
          margin: 0 auto;
        }

        .pi-footer-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 32px;
          padding-bottom: 30px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .pi-footer-links {
          display: flex;
          gap: 54px;
          flex-wrap: wrap;
          font-size: 12.5px;
        }

        .pi-footer-col {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .pi-footer-col h4 {
          font-size: 11px;
          font-weight: 700;
          color: #e879f9;
          text-transform: uppercase;
          letter-spacing: 0.9px;
          margin-bottom: 4px;
        }

        .pi-footer-col a {
          color: rgba(255, 255, 255, 0.68);
          text-decoration: none;
          transition: color 0.2s;
        }

        .pi-footer-col a:hover { color: #ffffff; }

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
          .pi-hero {
            grid-template-columns: 1fr;
            text-align: center;
          }
          .pi-hero-sub, .pi-stats-row {
            margin-left: auto;
            margin-right: auto;
          }
          .pi-hero-actions { justify-content: center; }
          .pi-hero-right { align-items: center; }
          .pi-grid-3 { grid-template-columns: repeat(2, 1fr); }
          .pi-bento-hero-inner { grid-template-columns: 1fr; }
          .pi-contact-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 760px) {
          .pi-bento-half { grid-column: span 12; }
          .pi-form-row { grid-template-columns: 1fr; }
          .pi-nav, .pi-status-pill { display: none; }
          .pi-mobile-toggle { display: inline-flex; }
          .pi-header-outer { padding: 0 14px; top: 10px; }
          .pi-header { padding: 11px 14px; }
          .pi-main { padding: 24px 16px 120px; }
          .pi-hero-title { font-size: 38px; letter-spacing: -1.1px; }
          .pi-section-title { font-size: 28px; }
          .pi-stats-row { grid-template-columns: 1fr; }
          .pi-grid-3 { grid-template-columns: 1fr; }
          .pi-controls-right, .pi-search-wrap, .pi-search { width: 100%; }
          .pi-sort-select { width: 100%; }
          .pi-toast { left: 16px; right: 16px; top: 76px; text-align: center; }
          .pi-dock { gap: 10px; padding: 9px 12px 9px 14px; }
          .pi-dock-title { max-width: 140px; }
        }
      `}</style>

      {/* Ambient Glow + Film Grain Overlay */}
      <motion.div
        aria-hidden="true"
        className="pi-ambient-spot"
        style={{ background: ambientSpotlight }}
      />
      <svg aria-hidden="true" className="pi-film-grain">
        <filter id="piGrainFilter">
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#piGrainFilter)" />
      </svg>

      {/* Top Amethyst Accent & Scroll Progress */}
      <div className="top-glow-bar" />
      <motion.div className="scroll-progress-bar" style={{ scaleX: smoothPageScroll }} />

      {/* Existing 3D Globe / Constellation (Completely Untouched) */}
      <Suspense fallback={null}>
        <Canvas3D variant="home" />
      </Suspense>

      {/* ==================== 1. FLOATING GLASS NAVBAR ==================== */}
      <div className="pi-header-outer">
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
              <a href="#contact">Contact</a>
            </nav>
          </div>

          <div className="pi-header-right">
            <button
              type="button"
              className="pi-status-pill"
              onClick={handleCycleStatus}
              title="Click to switch your availability mode"
            >
              <span
                className="pi-sonar"
                style={{
                  backgroundColor: currentStatus.color,
                  color: currentStatus.color,
                  boxShadow: `0 0 8px ${currentStatus.color}`,
                }}
              />
              {currentStatus.short}
            </button>

            {isLoggedIn ? (
              <>
                <div className="pi-user-chip">
                  <div className="pi-avatar">{displayName.charAt(0).toUpperCase()}</div>
                  <span>{displayName}</span>
                </div>
                <button type="button" onClick={onLogout} className="pi-logout-btn">
                  Log out
                </button>
              </>
            ) : (
              <button type="button" onClick={onOpenLogin} className="pi-logout-btn">
                Log in
              </button>
            )}

            <button
              type="button"
              className="pi-mobile-toggle"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? '✕' : '☰'}
            </button>
          </div>
        </header>
      </div>

      {/* Animated Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'fixed',
              top: '76px',
              left: '14px',
              right: '14px',
              zIndex: 55,
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              padding: '18px 20px',
              borderRadius: '16px',
              background: 'rgba(12, 4, 26, 0.96)',
              WebkitBackdropFilter: 'blur(20px)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.14)',
              boxShadow: '0 24px 48px rgba(0,0,0,0.72)',
              fontSize: '14px',
            }}
          >
            <a href="#top" onClick={() => setMobileMenuOpen(false)} style={{ color: '#fff', textDecoration: 'none' }}>Overview</a>
            <a href="#spaces" onClick={() => setMobileMenuOpen(false)} style={{ color: '#fff', textDecoration: 'none' }}>Live Spaces</a>
            <a href="#architecture" onClick={() => setMobileMenuOpen(false)} style={{ color: '#fff', textDecoration: 'none' }}>Architecture</a>
            <a href="#contact" onClick={() => setMobileMenuOpen(false)} style={{ color: '#fff', textDecoration: 'none' }}>Contact</a>
            <button
              type="button"
              onClick={handleCycleStatus}
              className="pi-status-pill"
              style={{ alignSelf: 'flex-start', marginTop: '4px' }}
            >
              <span
                className="pi-sonar"
                style={{ backgroundColor: currentStatus.color, color: currentStatus.color }}
              />
              {currentStatus.label}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== 2. MAIN BODY ==================== */}
      <main id="top" className="pi-main">
        {/* HERO SECTION */}
        <div ref={heroRef} className="pi-hero-wrap">
          <motion.section
            className="pi-hero"
            style={{
              rotateX: heroRotateX,
              scale: heroScale,
              opacity: heroOpacity,
              willChange: 'transform, opacity',
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              style={{ y: heroLeftY }}
            >
              <span className="pi-badge pi-mono">
                <span className="pi-sonar" style={{ backgroundColor: '#e879f9', color: '#e879f9' }} />
                {isLoggedIn ? '2FA Verified Workspace' : 'PopIn Spatial Workspace'} • {displayName}
              </span>
              <h1 className="pi-hero-title">
                Connect, Build & Drop Into <span>3D Digital Spaces.</span>
              </h1>
              <p className="pi-hero-sub">
                Turn free lecture gaps and creative sprints into real-time collaboration.
                PopIn blends Three.js spatial rooms, live status presence, and verified
                creator hubs in one unified workspace.
              </p>

              <div className="pi-hero-actions">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsModalOpen(true)}
                  className="pi-btn-white"
                >
                  + Launch a PopIn Space
                </motion.button>
                <motion.a
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  href="#spaces"
                  className="pi-btn-glass"
                >
                  Browse Live Rooms ({spaces.length})
                </motion.a>
              </div>

              <div className="pi-stats-row">
                <div className="pi-stat-box">
                  <div className="pi-stat-val pi-mono">{totalLivePeople}</div>
                  <div className="pi-stat-lbl pi-mono">Online Right Now</div>
                </div>
                <div className="pi-stat-box">
                  <div className="pi-stat-val pi-mono">60 FPS</div>
                  <div className="pi-stat-lbl pi-mono">WebGL Engine</div>
                </div>
                <div className="pi-stat-box">
                  <div className="pi-stat-val pi-mono">2-Step</div>
                  <div className="pi-stat-lbl pi-mono">EmailJS OTP</div>
                </div>
              </div>
            </motion.div>

            {/* Right Column: Live Spatial Hub Preview Card */}
            <motion.div
              className="pi-hero-right"
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              style={{ y: heroRightY }}
            >
              <Tilt3DCard className="pi-hub-card">
                <div className="pi-hub-head pi-z-high pi-mono">
                  <span>◆ LIVE SPATIAL PULSE</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: '#4ade80' }}>
                    <span className="pi-sonar" style={{ backgroundColor: '#4ade80', color: '#4ade80' }} />
                    ONLINE
                  </span>
                </div>

                <div className="pi-hub-metric-grid pi-z-mid">
                  <div className="pi-hub-metric">
                    <div className="pi-hub-metric-val pi-mono">{spaces.length}</div>
                    <div className="pi-hub-metric-lbl">Active Rooms</div>
                  </div>
                  <div className="pi-hub-metric">
                    <div className="pi-hub-metric-val pi-mono">{joinedIds.length}</div>
                    <div className="pi-hub-metric-lbl">Rooms Joined</div>
                  </div>
                </div>

                {featuredSpace && (
                  <div className="pi-hub-featured pi-z-high">
                    <div className="pi-mono" style={{ fontSize: '10px', color: '#f0abfc', marginBottom: '5px', letterSpacing: '0.6px' }}>
                      TRENDING ROOM • {featuredSpace.category.toUpperCase()}
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 700, marginBottom: '10px' }}>
                      {featuredSpace.title}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <AvatarStack
                        avatars={featuredSpace.avatars}
                        total={
                          featuredSpace.participants +
                          (joinedIds.includes(featuredSpace.id) ? 1 : 0)
                        }
                      />
                      <button
                        type="button"
                        onClick={() => handleToggleJoin(featuredSpace)}
                        className="pi-join-btn"
                        style={{
                          padding: '6px 12px',
                          fontSize: '11.5px',
                          background: joinedIds.includes(featuredSpace.id)
                            ? 'rgba(74, 222, 128, 0.2)'
                            : '#ffffff',
                          color: joinedIds.includes(featuredSpace.id) ? '#4ade80' : '#090214',
                          border: joinedIds.includes(featuredSpace.id)
                            ? '1px solid rgba(74, 222, 128, 0.45)'
                            : 'none',
                        }}
                      >
                        {joinedIds.includes(featuredSpace.id) ? '✓ In Room' : 'Pop In →'}
                      </button>
                    </div>
                  </div>
                )}

                <p className="pi-hub-desc pi-z-low">
                  Sync with peers between lectures, review WebGL shaders, or launch your own
                  focused sprint room in seconds.
                </p>
              </Tilt3DCard>
            </motion.div>
          </motion.section>
        </div>

        {/* ==================== 3. LIVE SPACES DIRECTORY ==================== */}
        <Scroll3DSection id="spaces" className="pi-section">
          <div className="pi-section-top">
            <div>
              <span className="pi-section-kicker pi-mono">01 / DIRECTORY</span>
              <h2 className="pi-section-title">Live Campus & Creator Spaces</h2>
              <p className="pi-section-sub">
                Filter by category, sort by momentum, or search tags to drop into an active session.
              </p>
            </div>
            <motion.button
              type="button"
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setIsModalOpen(true)}
              className="pi-btn-white"
            >
              + Create Room
            </motion.button>
          </div>

          <div className="pi-controls-bar">
            <div className="pi-tabs">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`pi-tab ${activeCategory === cat ? 'active' : ''}`}
                >
                  {activeCategory === cat && (
                    <motion.div
                      layoutId="activeTabPill"
                      className="pi-tab-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span>{cat}</span>
                </button>
              ))}
            </div>

            <div className="pi-controls-right">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="pi-sort-select"
                aria-label="Sort spaces"
              >
                <option value="active">Sort: Most Active</option>
                <option value="newest">Sort: Newest</option>
              </select>

              <div className="pi-search-wrap">
                <input
                  type="text"
                  placeholder="Search spaces, hosts, tags..."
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
          </div>

          <div className="pi-grid-3">
            <AnimatePresence mode="popLayout">
              {filteredSpaces.length === 0 ? (
                <motion.div
                  key="empty-state"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="pi-space-card"
                  style={{
                    gridColumn: '1 / -1',
                    alignItems: 'center',
                    textAlign: 'center',
                    padding: '44px 24px',
                  }}
                >
                  <h3>No matching spaces found</h3>
                  <p style={{ fontSize: '13px', color: '#c4b5fd', margin: '8px 0 18px' }}>
                    Clear your filter or launch a brand-new room for this topic.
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
                </motion.div>
              ) : (
                filteredSpaces.map((space) => {
                  const isJoined = joinedIds.includes(space.id);
                  const roomTotal = space.participants + (isJoined ? 1 : 0);
                  return (
                    <motion.div
                      key={space.id}
                      initial={{ opacity: 0, y: 18, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{ duration: 0.28 }}
                      style={{ height: '100%' }}
                    >
                      <Tilt3DCard className="pi-space-card">
                        <div style={{ transformStyle: 'preserve-3d' }}>
                          <div className="pi-card-top pi-z-low">
                            <span className="pi-cat-pill pi-mono">{space.category}</span>
                            <span className="pi-gap-time pi-mono">
                              <span
                                className="pi-sonar"
                                style={{
                                  width: '6px',
                                  height: '6px',
                                  backgroundColor: '#4ade80',
                                  color: '#4ade80',
                                }}
                              />
                              {space.gapTime}
                            </span>
                          </div>

                          <h3 className="pi-z-high">{space.title}</h3>

                          <div className="pi-host-row pi-z-low">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span>
                                Hosted by <strong>{space.host}</strong>
                              </span>
                              {space.verified && (
                                <span title="Verified Creator" style={{ color: '#e879f9', fontWeight: 700 }}>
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

                          <div className="pi-tags-row pi-z-mid">
                            {space.tags.map((tag, i) => (
                              <button
                                key={`${space.id}-${tag}-${i}`}
                                type="button"
                                onClick={() => handleTagClick(tag)}
                                className="pi-tag pi-mono"
                                title={`Filter by #${tag}`}
                              >
                                #{tag}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="pi-card-footer pi-z-high">
                          <AvatarStack avatars={space.avatars} total={roomTotal} />

                          <button
                            type="button"
                            onClick={() => handleToggleJoin(space)}
                            className="pi-join-btn"
                            style={{
                              background: isJoined ? 'rgba(74, 222, 128, 0.16)' : '#ffffff',
                              color: isJoined ? '#4ade80' : '#090214',
                              border: isJoined ? '1px solid rgba(74, 222, 128, 0.45)' : 'none',
                            }}
                          >
                            {isJoined ? '✓ Popped In' : 'Pop In →'}
                          </button>
                        </div>
                      </Tilt3DCard>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </div>
        </Scroll3DSection>

        {/* ==================== 4. ASYMMETRIC BENTO ARCHITECTURE ==================== */}
        <Scroll3DSection id="architecture" className="pi-section">
          <div className="pi-section-top">
            <div>
              <span className="pi-section-kicker pi-mono">02 / ARCHITECTURE</span>
              <h2 className="pi-section-title">Engineered for Speed & Depth</h2>
              <p className="pi-section-sub">
                A modular stack uniting Three.js spatial visuals, spring-driven UI physics, and 2-step verified access.
              </p>
            </div>
          </div>

          <div className="pi-bento-grid">
            {/* Hero Full-Width Bento Card */}
            <Tilt3DCard wrapperClassName="pi-bento-wide" className="pi-space-card">
              <div className="pi-bento-hero-inner">
                <div style={{ transformStyle: 'preserve-3d' }}>
                  <div className="pi-icon-badge pi-z-mid">
                    <IconCube />
                  </div>
                  <div
                    className="pi-mono pi-z-low"
                    style={{ fontSize: '11px', fontWeight: 700, color: '#e879f9', letterSpacing: '0.9px', marginBottom: '8px' }}
                  >
                    01 / CRYSTAL 3D ENGINE
                  </div>
                  <h3 className="pi-z-high" style={{ fontSize: '26px', marginBottom: '10px' }}>
                    Interactive WebGL Spaces & Motion Depth
                  </h3>
                  <p
                    className="pi-z-mid"
                    style={{ fontSize: '14px', lineHeight: '1.7', color: 'rgba(255, 255, 255, 0.76)', maxWidth: '580px' }}
                  >
                    Your background 3D globe stays GPU-accelerated while every foreground layer glides smoothly
                    with Framer Motion spring physics, multi-layer perspective depth, and real-time specular reflections.
                  </p>
                </div>

                <div className="pi-telemetry-panel pi-z-high">
                  <div className="pi-tel-row">
                    <div className="pi-tel-label pi-mono">
                      <span>RENDER PIPELINE</span>
                      <span style={{ color: '#e879f9' }}>GPU / R3F</span>
                    </div>
                    <div className="pi-tel-track">
                      <div className="pi-tel-fill" style={{ width: '94%' }} />
                    </div>
                  </div>
                  <div className="pi-tel-row">
                    <div className="pi-tel-label pi-mono">
                      <span>SCROLL SMOOTHNESS</span>
                      <span style={{ color: '#4ade80' }}>SPRING 60HZ</span>
                    </div>
                    <div className="pi-tel-track">
                      <div
                        className="pi-tel-fill"
                        style={{ width: '98%', background: 'linear-gradient(90deg, #10b981, #4ade80)' }}
                      />
                    </div>
                  </div>
                  <div className="pi-tel-row">
                    <div className="pi-tel-label pi-mono">
                      <span>CLIENT PERSISTENCE</span>
                      <span style={{ color: '#c4b5fd' }}>VALIDATED</span>
                    </div>
                    <div className="pi-tel-track">
                      <div className="pi-tel-fill" style={{ width: '90%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </Tilt3DCard>

            {/* Half Bento Card 2 */}
            <Tilt3DCard
              wrapperClassName="pi-bento-half"
              className="pi-space-card"
              glareColor="rgba(168, 85, 247, 0.24)"
            >
              <div style={{ transformStyle: 'preserve-3d' }}>
                <div className="pi-icon-badge violet pi-z-mid">
                  <IconPulse />
                </div>
                <span
                  className="pi-mono pi-z-low"
                  style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#d8b4fe', letterSpacing: '0.9px', marginBottom: '8px' }}
                >
                  02 / INSTANT PRESENCE
                </span>
                <h3 className="pi-z-high" style={{ fontSize: '21px' }}>Dual Social & Focus Modes</h3>
                <p className="pi-z-mid" style={{ fontSize: '13.5px', lineHeight: '1.68', color: 'rgba(255, 255, 255, 0.74)', marginTop: '8px' }}>
                  Switch seamlessly between open hangout mode during free lecture gaps and deep focus mode for sprint sessions, synced directly inside your header status pill.
                </p>
              </div>
              <div className="pi-card-footer pi-z-high" style={{ marginTop: '22px' }}>
                <span className="pi-mono" style={{ fontSize: '11px', color: '#d8b4fe', fontWeight: 600 }}>
                  ⚡ REAL-TIME STATUS SYNC
                </span>
              </div>
            </Tilt3DCard>

            {/* Half Bento Card 3 */}
            <Tilt3DCard
              wrapperClassName="pi-bento-half"
              className="pi-space-card"
              glareColor="rgba(74, 222, 128, 0.18)"
            >
              <div style={{ transformStyle: 'preserve-3d' }}>
                <div className="pi-icon-badge emerald pi-z-mid">
                  <IconShield />
                </div>
                <span
                  className="pi-mono pi-z-low"
                  style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#4ade80', letterSpacing: '0.9px', marginBottom: '8px' }}
                >
                  03 / VERIFIED SECURITY
                </span>
                <h3 className="pi-z-high" style={{ fontSize: '21px' }}>Two-Step Protected Access</h3>
                <p className="pi-z-mid" style={{ fontSize: '13.5px', lineHeight: '1.68', color: 'rgba(255, 255, 255, 0.74)', marginTop: '8px' }}>
                  Optional login sessions stay guarded by 6-digit email verification via EmailJS, while hardened state parsing protects your workspace against malformed storage data.
                </p>
              </div>
              <div className="pi-card-footer pi-z-high" style={{ marginTop: '22px' }}>
                <span className="pi-mono" style={{ fontSize: '11px', color: '#4ade80', fontWeight: 600 }}>
                  ✓ EMAILJS 2FA VERIFIED
                </span>
              </div>
            </Tilt3DCard>
          </div>
        </Scroll3DSection>

        {/* ==================== 5. ELEVATED 3D CONTACT US ==================== */}
        <Scroll3DSection id="contact" className="pi-section">
          <div className="pi-section-top">
            <div>
              <span className="pi-section-kicker pi-mono">03 / CONTACT</span>
              <h2 className="pi-section-title">Start a Conversation</h2>
              <p className="pi-section-sub">
                Have a collaboration idea, 3D showcase request, or feedback on PopIn? Send a direct note.
              </p>
            </div>
          </div>

          <div className="pi-contact-grid">
            {/* Left Direct Hub Card */}
            <Tilt3DCard className="pi-space-card">
              <div className="pi-contact-left-inner">
                <div style={{ transformStyle: 'preserve-3d' }}>
                  <span
                    className="pi-badge pi-mono pi-z-low"
                    style={{ marginBottom: '16px', padding: '5px 12px', fontSize: '10px' }}
                  >
                    <span className="pi-sonar" style={{ width: '6px', height: '6px', backgroundColor: '#4ade80', color: '#4ade80' }} />
                    OPEN FOR COLLABORATIONS
                  </span>

                  <h3 className="pi-z-high" style={{ fontSize: '25px', lineHeight: 1.2, marginBottom: '10px' }}>
                    Let's Build Something Worth Dropping Into.
                  </h3>
                  <p className="pi-z-mid" style={{ fontSize: '13.5px', lineHeight: '1.7', color: 'rgba(255, 255, 255, 0.74)' }}>
                    Pick a topic below to pre-tag your message, or copy the direct inbox address to reach out from any app.
                  </p>

                  <div className="pi-z-mid" style={{ marginTop: '20px' }}>
                    <div className="pi-mono" style={{ fontSize: '10.5px', color: '#c4b5fd', letterSpacing: '0.7px', textTransform: 'uppercase' }}>
                      Select Inquiry Topic
                    </div>
                    <div className="pi-topic-grid">
                      {CONTACT_TOPICS.map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => {
                            setContactTopic(topic);
                            if (submittedDraft) setSubmittedDraft(null);
                          }}
                          className={`pi-topic-pill ${contactTopic === topic ? 'active' : ''}`}
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pi-z-high" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="pi-email-card">
                    <div className="pi-mono" style={{ fontSize: '10px', color: 'rgba(255, 255, 255, 0.55)', letterSpacing: '0.8px', textTransform: 'uppercase' }}>
                      Direct Email Inbox
                    </div>
                    <div className="pi-email-row">
                      <a href={`mailto:${CONTACT_EMAIL}`} className="pi-email-link">
                        <IconMail />
                        <span>{CONTACT_EMAIL}</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className={`pi-copy-btn ${emailCopied ? 'copied' : ''}`}
                        aria-label="Copy email address"
                      >
                        {emailCopied ? <IconCheck /> : <IconCopy />}
                        {emailCopied ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>

                  <div className="pi-contact-meta pi-mono">
                    <span>AVG RESPONSE: &lt; 24 HRS</span>
                    <a
                      href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#e879f9', textDecoration: 'none' }}
                    >
                      Open Gmail <IconExternal />
                    </a>
                  </div>
                </div>
              </div>
            </Tilt3DCard>

            {/* Right Interactive Composer Card */}
            <Tilt3DCard className="pi-space-card">
              <div style={{ transformStyle: 'preserve-3d', height: '100%', display: 'flex', flexDirection: 'column' }}>
                <div className="pi-terminal-bar pi-z-low">
                  <div className="pi-terminal-dots">
                    <span style={{ background: '#f472b6' }} />
                    <span style={{ background: '#c084fc' }} />
                    <span style={{ background: '#4ade80' }} />
                  </div>
                  <span className="pi-mono" style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.58)', letterSpacing: '0.6px' }}>
                    MESSAGE • {contactTopic.toUpperCase()}
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  {submittedDraft ? (
                    <motion.div
                      key="confirm-view"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      className="pi-draft-confirm"
                    >
                      <div className="pi-icon-badge emerald pi-z-mid" style={{ marginBottom: '4px' }}>
                        <IconCheck />
                      </div>
                      <h3 className="pi-z-high" style={{ fontSize: '23px' }}>
                        Message Ready to Send
                      </h3>
                      <p className="pi-z-mid" style={{ fontSize: '13.5px', lineHeight: 1.65, color: 'rgba(255, 255, 255, 0.76)' }}>
                        Thanks, <strong>{submittedDraft.name}</strong>. Your{' '}
                        <span style={{ color: '#f0abfc' }}>{submittedDraft.topic}</span> draft for{' '}
                        <strong>{CONTACT_EMAIL}</strong> is ready—launch it in Gmail or your default mail app below.
                      </p>

                      <div className="pi-draft-actions pi-z-high">
                        <a
                          href={submittedDraft.gmailUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="pi-btn-white"
                          style={{ flex: 1, minWidth: '150px' }}
                        >
                          Open in Gmail <IconExternal />
                        </a>
                        <a
                          href={submittedDraft.mailtoUrl}
                          className="pi-btn-glass"
                          style={{ flex: 1, minWidth: '140px' }}
                        >
                          <IconMail /> Mail App
                        </a>
                      </div>

                      <div className="pi-draft-actions pi-z-mid">
                        <button
                          type="button"
                          onClick={handleCopyDraft}
                          className={`pi-copy-btn ${draftCopied ? 'copied' : ''}`}
                        >
                          {draftCopied ? <IconCheck /> : <IconCopy />}
                          {draftCopied ? 'Draft Copied' : 'Copy Message Draft'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSubmittedDraft(null)}
                          className="pi-copy-btn"
                        >
                          Write Another
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.form
                      key="form-view"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      onSubmit={handleContactSubmit}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '15px',
                        flex: 1,
                        justifyContent: 'space-between',
                        transformStyle: 'preserve-3d',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', transformStyle: 'preserve-3d' }}>
                        <div className="pi-form-row pi-z-mid">
                          <div>
                            <label htmlFor="pi-contact-name" className="pi-field-label">
                              <span>Your Name</span>
                            </label>
                            <input
                              id="pi-contact-name"
                              type="text"
                              maxLength={80}
                              placeholder="Enter your name"
                              value={contactName}
                              onChange={(e) => setContactName(e.target.value)}
                              className="pi-input"
                              required
                            />
                          </div>

                          <div>
                            <label htmlFor="pi-contact-email" className="pi-field-label">
                              <span>Your Email</span>
                            </label>
                            <input
                              id="pi-contact-email"
                              type="email"
                              maxLength={120}
                              placeholder="you@example.com"
                              value={contactEmail}
                              onChange={(e) => setContactEmail(e.target.value)}
                              className="pi-input"
                              required
                            />
                          </div>
                        </div>

                        <div className="pi-z-mid">
                          <label htmlFor="pi-contact-msg" className="pi-field-label">
                            <span>Message</span>
                            <span className="pi-mono" style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.45)' }}>
                              {contactMessage.length}/1000
                            </span>
                          </label>
                          <textarea
                            id="pi-contact-msg"
                            maxLength={1000}
                            placeholder={`Tell us about your ${contactTopic.toLowerCase()}...`}
                            value={contactMessage}
                            onChange={(e) => setContactMessage(e.target.value)}
                            className="pi-textarea"
                            required
                          />
                        </div>
                      </div>

                      <div className="pi-z-high" style={{ paddingTop: '6px' }}>
                        <motion.button
                          type="submit"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="pi-btn-white"
                          style={{ width: '100%' }}
                        >
                          <IconSend /> Prepare & Send Message
                        </motion.button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </Tilt3DCard>
          </div>
        </Scroll3DSection>
      </main>

      {/* ==================== FLOATING ACTIVE ROOM DOCK ==================== */}
      <AnimatePresence>
        {activeRoom && (
          <motion.div
            className="pi-dock"
            initial={{ opacity: 0, y: 40, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 40, x: '-50%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          >
            <div className="pi-wave" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="pi-dock-info">
              <span className="pi-dock-title">{activeRoom.title}</span>
              <span className="pi-dock-meta pi-mono">
                CONNECTED • {activeRoom.participants + 1} IN ROOM
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleToggleJoin(activeRoom)}
              className="pi-dock-leave"
            >
              Leave
            </button>
            <button
              type="button"
              onClick={() => setDockDismissed(true)}
              className="pi-dock-close"
              aria-label="Hide active room dock"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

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
              <h3 id="pi-modal-title" style={{ fontSize: '23px', fontWeight: 700, marginBottom: '6px' }}>
                Launch a PopIn Space
              </h3>
              <p style={{ fontSize: '12.5px', color: '#c4b5fd', marginBottom: '20px' }}>
                Spin up a live room for peers or creators to drop into.
              </p>

              <form onSubmit={handleCreateSpace} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label htmlFor="pi-new-title" style={{ fontSize: '12px', color: '#cbd5e1' }}>
                    Space Title
                  </label>
                  <input
                    id="pi-new-title"
                    ref={titleInputRef}
                    type="text"
                    maxLength={80}
                    placeholder="e.g., Three.js Portfolio Review"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="pi-input"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="pi-new-cat" style={{ fontSize: '12px', color: '#cbd5e1' }}>
                    Category
                  </label>
                  <select
                    id="pi-new-cat"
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
                  <label htmlFor="pi-new-tags" style={{ fontSize: '12px', color: '#cbd5e1' }}>
                    Tags (comma-separated)
                  </label>
                  <input
                    id="pi-new-tags"
                    type="text"
                    maxLength={60}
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
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== FOOTER ==================== */}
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
                  fontSize: '12.5px',
                  lineHeight: '1.68',
                  color: 'rgba(255, 255, 255, 0.64)',
                  marginTop: '10px',
                }}
              >
                PopIn is your interactive spatial platform to connect, create, and turn bold
                ideas into reality.
              </p>
            </div>

            <div className="pi-footer-links">
              <div className="pi-footer-col">
                <h4 className="pi-mono">Platform</h4>
                <a href="#top">Overview</a>
                <a href="#spaces">Live Spaces</a>
                <a href="#architecture">Architecture</a>
                <a href="#contact">Contact</a>
              </div>
              <div className="pi-footer-col">
                <h4 className="pi-mono">Connect</h4>
                <a
                  href="https://github.com/UsmanAli309"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub (@UsmanAli309)
                </a>
                <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              </div>
            </div>
          </div>

          <div className="pi-footer-bottom">
            <span>© 2026 PopIn Studio • Crafted by Usman Ali</span>
            <span className="pi-mono" style={{ fontSize: '11px' }}>
              Secured with EmailJS 2-Step Verification
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;