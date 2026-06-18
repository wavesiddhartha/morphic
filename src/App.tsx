import React, { useState, useEffect, useRef } from 'react';
import { 
  Pin, 
  X, 
  Terminal, 
  ArrowUp,
  Settings,
  Sun,
  Moon,
  Search,
  FileText,
  MoreHorizontal,
  ArrowLeft
} from 'lucide-react';
import { PrimitiveRegistry, type CardBlueprint } from './engine/registry';
import { processUserIntent } from './engine/prompt';
import { db } from './db/database';
import { DangerWriter } from './components/DangerWriter';
import './App.css';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'canvas' | 'danger'>('canvas');
  const [apiKey, setApiKey] = useState<string>(() => 
    localStorage.getItem('morphic_nvidia_api_key') || 
    localStorage.getItem('morphic_gemini_api_key') || 
    ''
  );
  const [tempApiKey, setTempApiKey] = useState(apiKey);
  const [showSettings, setShowSettings] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [explanation, setExplanation] = useState<string>('');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('morphic_theme') as 'light' | 'dark') || 'dark';
  });
  
  // The active cards in the feed (combines pinned templates and ephemeral generations)
  const [cards, setCards] = useState<CardBlueprint[]>(() => {
    const saved = localStorage.getItem('morphic_pinned_cards');
    if (saved) {
      try {
        return JSON.parse(saved) as CardBlueprint[];
      } catch (e) {
        console.error('Failed to parse pinned cards:', e);
        return [];
      }
    }
    return [];
  });
  
  // Track which card is in "raw JSON" mode
  const [rawModes, setRawModes] = useState<Record<string, boolean>>({});

  const feedEndRef = useRef<HTMLDivElement>(null);

  const [showScratchpad, setShowScratchpad] = useState(false);
  const [scratchpadText, setScratchpadText] = useState('');
  const [pillActive, setPillActive] = useState<string | null>(null);
  const [isContextActive, setIsContextActive] = useState(false);
  const [showMoreDropdown, setShowMoreDropdown] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (showScratchpad) {
      const timer = setTimeout(() => {
        textareaRef.current?.focus();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [showScratchpad]);

  const handlePillClick = (label: string, query: string) => {
    setPillActive(label);
    setTimeout(() => {
      setPillActive(null);
      if (label === 'Track Health Habit') {
        setScratchpadText("Daily Health Tracker\n-----------------\nDate: " + new Date().toLocaleDateString() + "\nHabit: Exercise / Diet / Sleep\nNotes: ");
        setShowScratchpad(true);
      } else {
        handleSendCommand(query);
      }
    }, 500);
  };

  const handleOpenScratchpad = () => {
    if (!scratchpadText) {
      setScratchpadText("Quick Draft\n-----------\n");
    }
    setShowScratchpad(true);
  };

  const handleSaveScratchpad = async () => {
    if (!scratchpadText.trim()) return;
    try {
      await db.records.add({
        timestamp: Date.now(),
        category: 'scratchpad',
        name: 'Scratchpad Entry',
        value: 0,
        metadata: JSON.stringify({ content: scratchpadText })
      });
      setShowScratchpad(false);
      
      const newCard: CardBlueprint = {
        id: `card_${Date.now()}`,
        primitive: 'DataGrid',
        title: 'Saved Scratchpad Notes',
        props: {
          title: 'Workspace Draft logs',
          category: 'scratchpad',
          columns: [
            { key: 'timestamp', label: 'Saved At' },
            { key: 'content', label: 'Notes Content', isMetadata: true }
          ]
        },
        isPinned: false
      };
      setCards(prev => [...prev, newCard]);
    } catch (e) {
      console.error("Failed to save scratchpad:", e);
    }
  };

  // Handle theme transitions
  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
    localStorage.setItem('morphic_theme', theme);
  }, [theme]);



  // 2. Save cards helper (updates localStorage for pinned subset)
  const savePinnedCards = (updatedCards: CardBlueprint[]) => {
    const pinned = updatedCards.filter(c => c.isPinned);
    localStorage.setItem('morphic_pinned_cards', JSON.stringify(pinned));
  };

  // Scroll to bottom on load/update
  const scrollToBottom = () => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (cards.length > 0 && !isLoading) {
      scrollToBottom();
    }
  }, [cards, isLoading]);

  // Handle setting API key
  const handleSaveApiKey = () => {
    localStorage.setItem('morphic_nvidia_api_key', tempApiKey);
    setApiKey(tempApiKey);
    setShowSettings(false);
  };

  // Handle command execution
  const handleSendCommand = async (textToSend?: string) => {
    const query = (textToSend || inputText).trim();
    if (!query) return;

    if (!textToSend) {
      setInputText('');
    }
    
    setIsLoading(true);
    setExplanation('');

    try {
      const response = await processUserIntent(query, apiKey);
      
      // Map generated cards into blueprints with unique IDs
      const newBlueprints: CardBlueprint[] = response.cards.map((card, idx) => ({
        id: `card_${Date.now()}_${idx}`,
        primitive: card.primitive,
        title: card.title,
        props: card.props,
        isPinned: false
      }));

      setExplanation(response.explanation);
      
      // Append ephemeral blueprints to existing cards
      setCards(prev => {
        const next = [...prev, ...newBlueprints];
        return next;
      });
    } catch (err) {
      console.error('Error processing intent:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Discard card from feed
  const handleDismissCard = (id: string) => {
    setCards(prev => {
      const next = prev.filter(c => c.id !== id);
      savePinnedCards(next);
      return next;
    });
  };

  // Pin/Unpin card to keep in vault dashboard
  const handleTogglePin = (id: string) => {
    setCards(prev => {
      const next = prev.map(c => {
        if (c.id === id) {
          return { ...c, isPinned: !c.isPinned };
        }
        return c;
      });
      savePinnedCards(next);
      return next;
    });
  };

  const handleClearCanvas = () => {
    setCards([]);
    localStorage.removeItem('morphic_pinned_cards');
  };

  // Toggle raw view
  const handleToggleRaw = (id: string) => {
    setRawModes(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Suggestion pills handler
  const suggestionPills = [
    { label: 'Log Food Cost', query: 'log expense' },
    { label: 'View Money Budget', query: 'show finance dashboard' },
    { label: 'Log Code Study', query: 'log study hours' },
    { label: 'View Time Chart', query: 'show productivity summary' },
    { label: 'Track Health Habit', query: 'log health habit' }
  ];

  return (
    <div className="app-container">
      {/* Editorial Pinned Header */}
      <header className="app-header">
        <div className="logo-container">
          <span className="logo-text">MORPH\C</span>
        </div>
        <nav className="header-nav">
          <span className={`nav-link ${activeTab === 'canvas' ? 'active' : ''}`} onClick={() => setActiveTab('canvas')}>Canvas</span>
          <span className={`nav-link ${activeTab === 'danger' ? 'active' : ''}`} onClick={() => setActiveTab('danger')} style={{ marginRight: '16px', display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <span className="live-dot danger-dot" style={{ backgroundColor: 'var(--error)' }} /> Danger Writer
          </span>
          
          <button 
            id="settings-btn"
            className="btn-icon header-btn active-press"
            onClick={() => setShowSettings(true)}
            title="Settings"
          >
            <Settings size={15} strokeWidth={1.5} />
          </button>
          
          <button 
            id="theme-btn"
            className="btn-icon header-btn active-press"
            onClick={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')}
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          >
            {theme === 'light' ? <Moon size={15} strokeWidth={1.5} /> : <Sun size={15} strokeWidth={1.5} />}
          </button>

          <div className="status-badge">
            <span className="live-dot" />
            <span className="status-text">Local Sandbox</span>
          </div>
        </nav>
      </header>

      {activeTab === 'canvas' ? (
        <>
          {/* Workspace Cards Feed */}
          <main className="workspace-feed">
            {cards.length === 0 ? (
          <div className="empty-state">
            <h1 className="empty-title font-serif">
              Dynamic <span className="editorial-underline">canvas</span> and <span className="editorial-underline">interfaces</span> that put context at the frontier
            </h1>
            <p className="empty-subtitle fs-14">
              Morphic translates natural language intent into functional, structured micro-apps on the fly. All data is persisted locally in your secure sandboxed browser database.
            </p>
            <div className="suggestion-pills">
              {suggestionPills.map((p, idx) => {
                const isActiveFlash = pillActive === p.label;
                return (
                  <button 
                    key={idx} 
                    className={`pill fs-11 active-press ${isActiveFlash ? 'pill-active-flash' : ''}`} 
                    onClick={() => handlePillClick(p.label, p.query)}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          cards.map(card => {
            const PrimitiveComponent = PrimitiveRegistry[card.primitive];
            const isRawMode = !!rawModes[card.id];

            return (
              <div key={card.id} className="card-wrapper">
                {/* Action Bar Header */}
                <div className="card-actions-bar">
                  <span className="card-origin-text fs-9">
                    {card.primitive.toUpperCase()}
                  </span>
                  
                  <div className="card-controls">
                    {/* Raw JSON toggle */}
                    <button 
                      className={`btn-icon active-press ${isRawMode ? 'active' : ''}`}
                      onClick={() => handleToggleRaw(card.id)}
                      title="Inspect Schema"
                    >
                      <Terminal size={14} strokeWidth={1.5} stroke={isRawMode ? 'var(--text-primary)' : 'var(--text-secondary)'} />
                    </button>

                    {/* Pin to lock in workspace */}
                    <button 
                      className={`btn-icon active-press ${card.isPinned ? 'active' : ''}`}
                      onClick={() => handleTogglePin(card.id)}
                      title={card.isPinned ? 'Unpin from dashboard' : 'Pin to dashboard'}
                    >
                      <Pin size={14} strokeWidth={1.5} stroke={card.isPinned ? 'var(--text-primary)' : 'var(--text-secondary)'} style={{ fill: card.isPinned ? 'var(--text-primary)' : 'none' }} />
                    </button>

                    {/* Discard */}
                    <button 
                      className="btn-icon btn-danger-hover active-press"
                      onClick={() => handleDismissCard(card.id)}
                      title="Dismiss Card"
                    >
                      <X size={14} strokeWidth={1.5} stroke="var(--text-secondary)" />
                    </button>
                  </div>
                </div>

                {/* Card Body */}
                <div className="card-content">
                  {isRawMode ? (
                    <div className="raw-view">
                      <pre className="fs-10">{JSON.stringify({ primitive: card.primitive, props: card.props }, null, 2)}</pre>
                    </div>
                  ) : PrimitiveComponent ? (
                    <PrimitiveComponent {...card.props} />
                  ) : (
                    <div style={{ padding: 16 }} className="fs-13">Component {card.primitive} missing.</div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Loading Spinner */}
        {isLoading && (
          <div className="card-wrapper" style={{ borderStyle: 'dashed' }}>
            <div className="loading-indicator">
              <div className="spinner" />
              <span className="fs-11">Generative canvas molding...</span>
            </div>
          </div>
        )}

        {/* Dynamic Explanation Bar */}
        {explanation && !isLoading && (
          <div className="card-origin-text fs-10" style={{ textAlign: 'center', opacity: 0.85, padding: '4px 0' }}>
            💡 {explanation}
          </div>
        )}

        <div ref={feedEndRef} />
      </main>

      {/* Floating Input Command Bar at Bottom */}
      <div className="command-bar-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
        <div className="command-bar-inner">
          {/* Top Row: Search Icon + Input field */}
          <div className="search-card-top-row">
            <Search size={18} className="search-icon" />
            <input 
              id="command-input"
              type="text" 
              className="command-input fs-14" 
              placeholder="Mention a tab..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isLoading) {
                  handleSendCommand();
                }
              }}
              disabled={isLoading}
            />
          </div>

          {/* Bottom Row: Actions */}
          <div className="search-card-bottom-row">
            <div className="search-card-actions-left" style={{ position: 'relative' }}>
              <button 
                type="button"
                className={`search-action-pill fs-11 active-press ${isContextActive ? 'active' : ''}`} 
                onClick={() => setIsContextActive(prev => !prev)}
              >
                {isContextActive ? (
                  <>
                    <span style={{ marginRight: '4px', fontWeight: 600 }}>✓</span> Tabs & files added
                  </>
                ) : (
                  <>
                    <span style={{ marginRight: '4px', fontWeight: 600 }}>+</span> Add tabs or files
                  </>
                )}
              </button>
              
              <button 
                type="button"
                className={`search-action-icon-btn active-press ${showMoreDropdown ? 'active' : ''}`} 
                title="More options"
                onClick={() => setShowMoreDropdown(prev => !prev)}
              >
                <MoreHorizontal size={14} />
              </button>

              {showMoreDropdown && (
                <div className="search-dropdown-menu" style={{ left: '120px', width: '220px' }}>
                  <div className="dropdown-header fs-9">WORKSPACE OPTIONS</div>
                  <div className="dropdown-item" style={{ pointerEvents: 'none', opacity: 0.7 }}>
                    Database: <strong>Dexie (Local-First)</strong>
                  </div>
                  <div className="dropdown-item" onClick={() => { handleClearCanvas(); setShowMoreDropdown(false); }}>
                    🧹 <strong>Clear Workspace Canvas</strong>
                  </div>
                </div>
              )}
            </div>
            
            <div className="search-card-actions-right">
              <button 
                type="button"
                className="search-action-icon-btn active-press" 
                title="Open Scratchpad"
                onClick={handleOpenScratchpad}
              >
                <FileText size={14} />
              </button>
              <button 
                id="send-command-btn"
                className={`search-send-btn active-press ${inputText.trim() ? 'has-text' : ''}`}
                onClick={() => handleSendCommand()}
                disabled={isLoading || !inputText.trim()}
                title="Submit query"
              >
                <ArrowUp size={14} strokeWidth={3} />
              </button>
            </div>
          </div>
        </div>
      </div>
        </>
      ) : (
        <DangerWriter />
      )}

      {/* API Key / Configuration Modal */}
      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title font-sans" style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 8px 0' }}>AI Engine Settings</h3>
            <p className="modal-desc font-sans" style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              Input an NVIDIA API Key to activate dynamic LLM layout generation using Moonshot Kimi k2.6. If left empty, Morphic runs in local mock mode utilizing keyword classification.
            </p>
            
            <div className="form-group">
              <label htmlFor="api-key-input" className="form-label fs-9">NVIDIA API Key</label>
              <input 
                id="api-key-input"
                type="password" 
                className="form-input font-mono" 
                style={{ fontSize: '13px', borderRadius: '8px', padding: '10px 14px' }}
                placeholder="nvapi-..."
                value={tempApiKey}
                onChange={(e) => setTempApiKey(e.target.value)}
              />
            </div>

            <div className="modal-actions">
              <button 
                id="cancel-settings-btn" 
                className="btn-secondary fs-12 active-press" 
                onClick={() => {
                  setTempApiKey(apiKey);
                  setShowSettings(false);
                }}
              >
                Cancel
              </button>
              <button 
                id="save-config-btn" 
                className="btn-primary fs-12 active-press" 
                onClick={handleSaveApiKey}
              >
                Save Configuration
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scratchpad Workspace Overlay */}
      <div className={`scratchpad-overlay ${showScratchpad ? 'open' : ''}`}>
        <header className="scratchpad-header">
          <button 
            className="btn-secondary fs-12 active-press" 
            onClick={() => setShowScratchpad(false)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 14px' }}
          >
            <ArrowLeft size={14} /> Go Back
          </button>
          <span className="scratchpad-title">Workspace Scratchpad</span>
          <button 
            className="btn-primary fs-12 active-press" 
            onClick={handleSaveScratchpad}
            style={{ padding: '6px 16px' }}
          >
            Save to Vault
          </button>
        </header>
        
        <div className="scratchpad-body">
          <textarea
            ref={textareaRef}
            className="scratchpad-textarea"
            placeholder="Start writing notes, logs, or custom queries here..."
            value={scratchpadText}
            onChange={(e) => setScratchpadText(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
};

export default App;
