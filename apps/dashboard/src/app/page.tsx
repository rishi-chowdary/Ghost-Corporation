"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield,
  Hammer,
  Ticket,
  UserCheck,
  ScrollText,
  Bot,
  Terminal,
  Activity,
  Zap,
  Users,
  Lock,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Trash2,
  Plus,
  Volume2,
  Music,
  X,
} from "lucide-react";


const YoutubeIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className="h-4 w-4"
    {...props}
  >
    <path d="M23.498 6.163c-.272-1.022-1.074-1.826-2.099-2.098C19.539 3.545 12 3.545 12 3.545s-7.54 0-9.399.52c-1.025.272-1.827 1.076-2.1 2.098C0 8.021 0 12 0 12s0 3.979.501 5.837c.273 1.022 1.075 1.826 2.1 2.098 1.86.52 9.399.52 9.399.52s7.54 0 9.399-.52c1.025-.272 1.827-1.076 2.1-2.098C24 15.979 24 12 24 12s0-3.979-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

export default function Home() {
  const [activeTab, setActiveTab] = useState<"shield" | "mod" | "tickets" | "music" | "youtube" | "verification" | "whitelists" | "welcome" | "goodbye">("shield");
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [guildsList, setGuildsList] = useState<{ id: string; name: string; icon: string | null }[]>([]);
  const [isLoadingGuilds, setIsLoadingGuilds] = useState(false);
  const [clientId, setClientId] = useState<string | null>(null);

  // Guild Channels & Roles lists fetched from Discord API
  const [guildChannels, setGuildChannels] = useState<{ id: string; name: string }[]>([]);
  const [guildVoiceChannels, setGuildVoiceChannels] = useState<{ id: string; name: string }[]>([]);
  const [guildCategories, setGuildCategories] = useState<{ id: string; name: string }[]>([]);
  const [guildRoles, setGuildRoles] = useState<{ id: string; name: string }[]>([]);
  const [isLoadingGuildInfo, setIsLoadingGuildInfo] = useState(false);

  // YouTube Config Tab States
  const [feeds, setFeeds] = useState<any[]>([]);
  const [isLoadingFeeds, setIsLoadingFeeds] = useState(true);
  const [urlInput, setUrlInput] = useState("");
  const [channelInput, setChannelInput] = useState("");
  const [customTitleInput, setCustomTitleInput] = useState("🎬 NEW VIDEO: {video_title}");
  const [customMsgInput, setCustomMsgInput] = useState("🔔 **{channel_name}** just posted a new video!");
  const [pingRoleInput, setPingRoleInput] = useState("@everyone");
  const [friendlyNameInput, setFriendlyNameInput] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Verification Gate Config States
  const [verifyEnabled, setVerifyEnabled] = useState(false);
  const [verifyChannelId, setVerifyChannelId] = useState("");
  const [verifyRoleId, setVerifyRoleId] = useState("");
  const [verifyUnverifiedRoleId, setVerifyUnverifiedRoleId] = useState("");
  const [verifyTitle, setVerifyTitle] = useState("Server Verification Required");
  const [verifyDescription, setVerifyDescription] = useState("Click the button below to verify your account and gain access to the server.");
  const [verifyButtonLabel, setVerifyButtonLabel] = useState("Verify");
  const [verifyError, setVerifyError] = useState("");
  const [verifySuccess, setVerifySuccess] = useState("");
  const [isVerifyingSubmit, setIsVerifyingSubmit] = useState(false);

  // Ticket Config States
  const [ticketPanels, setTicketPanels] = useState<any[]>([]);
  const [editingPanelId, setEditingPanelId] = useState<string | null>(null);
  
  const [ticketPanelChannelId, setTicketPanelChannelId] = useState("");
  const [ticketTargetChannelId, setTicketTargetChannelId] = useState("");
  const [ticketTranscriptChannelId, setTicketTranscriptChannelId] = useState("");
  const [ticketTranscriptDmUserId, setTicketTranscriptDmUserId] = useState("");
  const [ticketManagerRoleId, setTicketManagerRoleId] = useState("");
  const [ticketTitle, setTicketTitle] = useState("Support Tickets");
  const [ticketDescription, setTicketDescription] = useState("Select a product or category below to open a private support ticket.");
  const [ticketCategories, setTicketCategories] = useState<{ id: string; name: string; buttonLabel: string; description?: string }[]>([]);
  const [ticketDropdowns, setTicketDropdowns] = useState<{ id: string; placeholder: string; options: { id: string; name: string; buttonLabel: string; description?: string }[] }[]>([
    { id: "menu1", placeholder: "Select a product to open a ticket...", options: [] },
  ]);
  const [ticketPanelType, setTicketPanelType] = useState<"dropdown" | "buttons">("dropdown");
  const [ticketDropdownPlaceholder, setTicketDropdownPlaceholder] = useState("Select a product to open a ticket...");
  const [ticketButtonLabel, setTicketButtonLabel] = useState("Create Ticket");
  const [ticketColor, setTicketColor] = useState("#10b981");
  const [ticketImageUrl, setTicketImageUrl] = useState("");
  const [ticketThumbnailUrl, setTicketThumbnailUrl] = useState("");
  const [ticketImageError, setTicketImageError] = useState(false);
  const [ticketThumbError, setTicketThumbError] = useState(false);
  const [ticketFooterText, setTicketFooterText] = useState("");
  const [ticketFooterIconUrl, setTicketFooterIconUrl] = useState("");
  const [ticketAuthorName, setTicketAuthorName] = useState("");
  const [ticketAuthorIconUrl, setTicketAuthorIconUrl] = useState("");
  const [ticketMentions, setTicketMentions] = useState("");
  const [ticketWelcomeMessage, setTicketWelcomeMessage] = useState("");
  const [ticketCloseBtnLabel, setTicketCloseBtnLabel] = useState("");
  const [ticketError, setTicketError] = useState("");
  const [ticketSuccess, setTicketSuccess] = useState("");
  const [isTicketSubmit, setIsTicketSubmit] = useState(false);

  // Music & Playlists States
  const [musicPlaylists, setMusicPlaylists] = useState<any[]>([]);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [newPlaylistDesc, setNewPlaylistDesc] = useState("");
  const [selectedPlaylistName, setSelectedPlaylistName] = useState<string | null>(null);
  const [newTrackQuery, setNewTrackQuery] = useState("");
  const [musicDeployChannelId, setMusicDeployChannelId] = useState("");
  const [musicDeployTitle, setMusicDeployTitle] = useState("🎵 Server Music & Playlists");
  const [musicError, setMusicError] = useState("");
  const [musicSuccess, setMusicSuccess] = useState("");
  const [isMusicLoading, setIsMusicLoading] = useState(false);
  const [bulkImportProgress, setBulkImportProgress] = useState<{
    current: number;
    total: number;
    added: number;
    failed: number;
  } | null>(null);

  // Welcome Config States
  const [welcomeEnabled, setWelcomeEnabled] = useState(false);
  const [welcomeChannelId, setWelcomeChannelId] = useState("");
  const [welcomeTitle, setWelcomeTitle] = useState("Welcome to {server}!");
  const [welcomeDescription, setWelcomeDescription] = useState("Welcome {user}! We are glad to have you here.");
  const [welcomeImageUrl, setWelcomeImageUrl] = useState("");
  const [welcomeThumbnailUrl, setWelcomeThumbnailUrl] = useState("");
  const [welcomeWithMemberCount, setWelcomeWithMemberCount] = useState(true);
  const [globalEmbedColor, setGlobalEmbedColor] = useState("#5865F2");
  const [welcomeError, setWelcomeError] = useState("");
  const [welcomeSuccess, setWelcomeSuccess] = useState("");
  const [isWelcomeSubmit, setIsWelcomeSubmit] = useState(false);

  // Goodbye Config States
  const [goodbyeEnabled, setGoodbyeEnabled] = useState(false);
  const [goodbyeChannelId, setGoodbyeChannelId] = useState("");
  const [goodbyeTitle, setGoodbyeTitle] = useState("Goodbye from {server}!");
  const [goodbyeDescription, setGoodbyeDescription] = useState("Goodbye {user}! We are sad to see you go.");
  const [goodbyeImageUrl, setGoodbyeImageUrl] = useState("");
  const [goodbyeThumbnailUrl, setGoodbyeThumbnailUrl] = useState("");
  const [goodbyeWithMemberCount, setGoodbyeWithMemberCount] = useState(true);
  const [goodbyeError, setGoodbyeError] = useState("");
  const [goodbyeSuccess, setGoodbyeSuccess] = useState("");
  const [isGoodbyeSubmit, setIsGoodbyeSubmit] = useState(false);

  // Moderation / Spam Filter States
  const [spamFilterEnabled, setSpamFilterEnabled] = useState(false);
  const [spamKeywords, setSpamKeywords] = useState<string[]>([]);
  const [spamMaxLimit, setSpamMaxLimit] = useState(3);
  const [spamPunishment, setSpamPunishment] = useState<"WARN" | "MUTE" | "KICK" | "BAN">("WARN");
  const [spamFilterError, setSpamFilterError] = useState("");
  const [spamFilterSuccess, setSpamFilterSuccess] = useState("");
  const [isSpamFilterSubmit, setIsSpamFilterSubmit] = useState(false);

  // Whitelists Tab States
  const [generalWhitelist, setGeneralWhitelist] = useState<{ id: string; username: string; avatar: string }[]>([]);
  const [linkWhitelist, setLinkWhitelist] = useState<{ id: string; username: string; avatar: string }[]>([]);
  const [exeWhitelist, setExeWhitelist] = useState<{ id: string; username: string; avatar: string }[]>([]);
  const [commandWhitelist, setCommandWhitelist] = useState<{ id: string; username: string; avatar: string }[]>([]);
  const [botWhitelist, setBotWhitelist] = useState<{ id: string; username: string; avatar: string }[]>([]);
  
  // Ghost Shield Config States
  const [shieldSecurityLevel, setShieldSecurityLevel] = useState<"LOW" | "MEDIUM" | "HIGH" | "MILITARY">("MEDIUM");
  const [shieldAntiSpam, setShieldAntiSpam] = useState(true);
  const [shieldAntiInvite, setShieldAntiInvite] = useState(true);
  const [shieldAntiLink, setShieldAntiLink] = useState(true);
  const [shieldAntiNuke, setShieldAntiNuke] = useState(true);
  const [shieldAntiNukePunishment, setShieldAntiNukePunishment] = useState<"STRIP_ROLES" | "KICK" | "BAN">("STRIP_ROLES");
  const [shieldError, setShieldError] = useState("");
  const [shieldSuccess, setShieldSuccess] = useState("");
  const [isShieldSubmit, setIsShieldSubmit] = useState(false);
  const [isLoadingWhitelist, setIsLoadingWhitelist] = useState(true);
  const [generalInput, setGeneralInput] = useState("");
  const [linkInput, setLinkInput] = useState("");
  const [exeInput, setExeInput] = useState("");
  const [commandInput, setCommandInput] = useState("");
  const [botInput, setBotInput] = useState("");
  const [whitelistError, setWhitelistError] = useState("");
  const [whitelistSuccess, setWhitelistSuccess] = useState("");

  // Account Age Gate States
  const [ageGateEnabled, setAgeGateEnabled] = useState(false);
  const [ageGateMinDays, setAgeGateMinDays] = useState(2);
  const [ageGateError, setAgeGateError] = useState("");
  const [ageGateSuccess, setAgeGateSuccess] = useState("");
  const [isAgeGateSubmit, setIsAgeGateSubmit] = useState(false);

  // Authentication states
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [adminExists, setAdminExists] = useState<boolean | null>(null); // null = still checking
  const [authUsername, setAuthUsername] = useState<string>("");
  const [authLoading, setAuthLoading] = useState(true);

  // Auth form states
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [authFormSubmitting, setAuthFormSubmitting] = useState(false);

  useEffect(() => {
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkAuth = async () => {
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated) {
          setIsAuthenticated(true);
          setAuthUsername(data.username);
          fetchGuildsList();
        } else {
          setIsAuthenticated(false);
          await checkAdminExists();
        }
      } else {
        setIsAuthenticated(false);
        await checkAdminExists();
      }
    } catch (err) {
      setIsAuthenticated(false);
      await checkAdminExists();
    } finally {
      setAuthLoading(false);
    }
  };


  const fetchGuildsList = async () => {
    setIsLoadingGuilds(true);
    try {
      const res = await fetch("/api/discord/guilds");
      if (res.status === 401) {
        setIsAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (data.clientId) {
        setClientId(data.clientId);
      }
      if (data.guilds) {
        setGuildsList(data.guilds);
      }
    } catch (err) {
      console.error("Failed to fetch guilds list:", err);
    } finally {
      setIsLoadingGuilds(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && selectedGuildId) {
      fetchFeeds();
      fetchVerification();
      fetchTickets();
      fetchMusicPlaylists();
      fetchWelcome();
      fetchGoodbye();
      fetchGuildInfo();
      fetchWhitelists();
      fetchShield();
      fetchAgeGate();
      fetchModeration();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, selectedGuildId]);

  const checkAdminExists = async () => {
    try {
      const checkRes = await fetch("/api/auth/check");
      const checkData = await checkRes.json();
      setAdminExists(checkData.exists);
    } catch (err) {
      console.error("Failed to check if admin exists:", err);
      setAdminExists(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");
    setAuthFormSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: usernameInput, password: passwordInput }),
      });
      const data = await res.json();
      if (res.ok) {
        setAuthSuccess("Access granted. Initializing system...");
        setUsernameInput("");
        setPasswordInput("");
        setTimeout(() => {
          setIsAuthenticated(true);
          setAuthUsername(data.username);
          fetchFeeds();
          fetchVerification();
          fetchTickets();
          fetchWelcome();
          fetchGoodbye();
          fetchGuildInfo();
          fetchWhitelists();
          fetchShield();
          fetchAgeGate();

        }, 1000);
      } else {
        setAuthError(data.error || "Authentication failed. Access denied.");
      }
    } catch (err) {
      setAuthError("Interface connection timeout.");
    } finally {
      setAuthFormSubmitting(false);
    }
  };

  const handleRegisterAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");
    setAuthFormSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: usernameInput, password: passwordInput }),
      });
      const data = await res.json();
      if (res.ok) {
        setAuthSuccess("Administrator account created successfully!");
        setUsernameInput("");
        setPasswordInput("");
        setTimeout(() => {
          setIsAuthenticated(true);
          setAuthUsername(data.username);
          fetchFeeds();
          fetchVerification();
          fetchTickets();
          fetchWelcome();
          fetchGoodbye();
          fetchGuildInfo();
          fetchWhitelists();
          fetchShield();
          fetchAgeGate();
          fetchModeration();
        }, 1000);
      } else {
        setAuthError(data.error || "Failed to create administrator account.");
      }
    } catch (err) {
      setAuthError("Interface connection timeout.");
    } finally {
      setAuthFormSubmitting(false);
    }
  };

  const fetchShield = async () => {
    try {
      const res = await fetch(`/api/shield?guildId=${selectedGuildId}`);
      if (res.ok) {
        const data = await res.json();
        setShieldSecurityLevel(data.securityLevel || "MEDIUM");
        if (data.config) {
          setShieldAntiSpam(data.config.antiSpam ?? true);
          setShieldAntiInvite(data.config.antiInvite ?? true);
          setShieldAntiLink(data.config.antiLink ?? true);
          setShieldAntiNuke(data.config.antiNuke ?? true);
        }
        if (data.limits) {
          setShieldAntiNukePunishment(data.limits.punishment || "STRIP_ROLES");
        }
      }
    } catch (err) {
      console.error("Failed to fetch shield config:", err);
    }
  };

  const fetchAgeGate = async () => {
    try {
      const res = await fetch(`/api/account-age-gate?guildId=${selectedGuildId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.config) {
          setAgeGateEnabled(data.config.enabled ?? false);
          setAgeGateMinDays(data.config.minAgeDays ?? 2);
        }
      }
    } catch (err) {
      console.error("Failed to fetch age gate config:", err);
    }
  };

  const handleSaveAgeGate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAgeGateError("");
    setAgeGateSuccess("");
    setIsAgeGateSubmit(true);
    try {
      const res = await fetch("/api/account-age-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guildId: selectedGuildId,
          enabled: ageGateEnabled,
          minAgeDays: ageGateMinDays,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setAgeGateSuccess(data.message || "Account Age Gate saved!");
        setTimeout(() => setAgeGateSuccess(""), 3000);
      } else {
        setAgeGateError(data.error || "Failed to save Account Age Gate.");
      }
    } catch (err) {
      setAgeGateError("Network error occurred.");
    } finally {
      setIsAgeGateSubmit(false);
    }
  };

  const fetchModeration = async () => {
    try {
      const res = await fetch(`/api/moderation?guildId=${selectedGuildId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.spamFilterConfig) {
          setSpamFilterEnabled(data.spamFilterConfig.enabled ?? false);
          setSpamKeywords(data.spamFilterConfig.keywords ?? []);
          setSpamMaxLimit(data.spamFilterConfig.maxLimit ?? 3);
          setSpamPunishment(data.spamFilterConfig.punishment ?? "WARN");
        }
      }
    } catch (err) {
      console.error("Failed to fetch moderation config:", err);
    }
  };

  const handleSaveSpamFilter = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedGuildId) {
      setSpamFilterError("Please select a server from the sidebar first.");
      return;
    }
    setSpamFilterError("");
    setSpamFilterSuccess("");
    setIsSpamFilterSubmit(true);
    try {
      const res = await fetch("/api/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guildId: selectedGuildId,
          spamFilterConfig: {
            enabled: spamFilterEnabled,
            keywords: spamKeywords,
            maxLimit: spamMaxLimit,
            punishment: spamPunishment,
          }
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSpamFilterSuccess("Spam Filter settings saved!");
        setTimeout(() => setSpamFilterSuccess(""), 3000);
      } else {
        setSpamFilterError(data.error || "Failed to save Spam Filter settings.");
      }
    } catch (err) {
      setSpamFilterError("Failed to deploy Spam Filter settings. Please try again.");
    } finally {
      setIsSpamFilterSubmit(false);
    }
  };

  const handleSaveShield = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setShieldError("");
    setShieldSuccess("");
    setIsShieldSubmit(true);

    try {
      const res = await fetch("/api/shield", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guildId: selectedGuildId,
          securityLevel: shieldSecurityLevel,
          config: {
            antiSpam: shieldAntiSpam,
            antiInvite: shieldAntiInvite,
            antiLink: shieldAntiLink,
            antiNuke: shieldAntiNuke,
          },
          limits: {
            punishment: shieldAntiNukePunishment,
          },
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setShieldSuccess("Shield configuration actively deployed!");
        setTimeout(() => setShieldSuccess(""), 3000);
      } else {
        setShieldError(data.error || "Failed to save shield configuration.");
      }
    } catch (err) {
      setShieldError("Connection lost while attempting to deploy.");
    } finally {
      setIsShieldSubmit(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setIsAuthenticated(false);
      setAuthUsername("");
      setSelectedGuildId(null);
      await checkAdminExists();
    } catch (err) {
      alert("Failed to terminate session safely.");
    }
  };




  const fetchGuildInfo = async () => {
    setIsLoadingGuildInfo(true);
    try {
      const res = await fetch(`/api/discord/guild-info?guildId=${selectedGuildId}`);
      if (res.status === 401) {
        setIsAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setGuildChannels(data.channels || []);
        setGuildVoiceChannels(data.voiceChannels || []);
        setGuildCategories(data.categories || []);
        setGuildRoles(data.roles || []);
      }
    } catch (err) {
      console.error("Failed to fetch guild channels/roles:", err);
    } finally {
      setIsLoadingGuildInfo(false);
    }
  };

  const fetchFeeds = async () => {
    setIsLoadingFeeds(true);
    try {
      const res = await fetch(`/api/youtube?guildId=${selectedGuildId}`);
      if (res.status === 401) {
        setIsAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (data.feeds) {
        setFeeds(data.feeds);
      }
    } catch (err) {
      console.error("Failed to fetch feeds:", err);
    } finally {
      setIsLoadingFeeds(false);
    }
  };

  const fetchVerification = async () => {
    try {
      const res = await fetch(`/api/verification?guildId=${selectedGuildId}`);
      const data = await res.json();
      if (data.config) {
        setVerifyEnabled(data.config.enabled);
        setVerifyChannelId(data.config.channelId || "");
        setVerifyRoleId(data.config.roleId || "");
        setVerifyUnverifiedRoleId(data.config.unverifiedRoleId || "");
        setVerifyTitle(data.config.title || "Server Verification Required");
        setVerifyDescription(data.config.description || "Click the button below to verify your account and gain access to the server.");
        setVerifyButtonLabel(data.config.buttonLabel || "Verify");
      }
    } catch (err) {
      console.error("Failed to fetch verification config:", err);
    }
  };

  const fetchTickets = async () => {
    try {
      const res = await fetch(`/api/tickets?guildId=${selectedGuildId}`);
      const data = await res.json();
      if (data.panels) {
        setTicketPanels(data.panels);
      }
    } catch (err) {
      console.error("Failed to fetch tickets config:", err);
    }
  };

  const fetchMusicPlaylists = async () => {
    try {
      const res = await fetch(`/api/music?guildId=${selectedGuildId}`);
      const data = await res.json();
      if (res.ok && data.playlists) {
        setMusicPlaylists(data.playlists);
        if (data.playlists.length > 0 && !selectedPlaylistName) {
          setSelectedPlaylistName(data.playlists[0].name);
        }
      }
    } catch (err) {
      console.error("Failed to fetch music playlists:", err);
    }
  };

  const handleMusicAction = async (payload: Record<string, any>) => {
    setIsMusicLoading(true);
    setMusicError("");
    setMusicSuccess("");
    try {
      const res = await fetch("/api/music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guildId: selectedGuildId, ...payload }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.playlists) setMusicPlaylists(data.playlists);
        setMusicSuccess(data.message || "Updated successfully!");
        return true;
      } else {
        setMusicError(data.error || "Failed to update music configuration.");
        return false;
      }
    } catch {
      setMusicError("Network error occurred.");
      return false;
    } finally {
      setIsMusicLoading(false);
    }
  };

  const handleBulkFileImport = async (e: React.ChangeEvent<HTMLInputElement>, playlistName: string, currentCount: number) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !selectedGuildId) return;

    const remaining = 1000 - currentCount;
    if (remaining <= 0) {
      setMusicError(`Playlist "${playlistName}" has already reached the 1000-song limit.`);
      return;
    }

    setIsMusicLoading(true);
    setMusicError("");
    setMusicSuccess("");
    setBulkImportProgress(null);

    try {
      const form = new FormData();
      form.append("file", file);

      const parseRes = await fetch("/api/music", {
        method: "POST",
        body: form,
      });
      const parseData = await parseRes.json();
      if (!parseRes.ok || !Array.isArray(parseData.songs)) {
        setMusicError(parseData.error || "Failed to read songs from file.");
        return;
      }

      const songsToImport: string[] = parseData.songs.slice(0, remaining);
      const batchSize = 10;
      let totalAdded = 0;
      let totalFailed = 0;

      setBulkImportProgress({ current: 0, total: songsToImport.length, added: 0, failed: 0 });

      for (let i = 0; i < songsToImport.length; i += batchSize) {
        const batch = songsToImport.slice(i, i + batchSize);
        const res = await fetch("/api/music", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            guildId: selectedGuildId,
            action: "bulk_add_tracks",
            playlistName,
            queries: batch,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setMusicError(data.error || "Import stopped due to an error.");
          break;
        }
        if (data.playlists) setMusicPlaylists(data.playlists);
        totalAdded += data.addedCount || 0;
        totalFailed += data.failedCount || 0;
        setBulkImportProgress({
          current: Math.min(i + batch.length, songsToImport.length),
          total: songsToImport.length,
          added: totalAdded,
          failed: totalFailed,
        });
      }

      setMusicSuccess(
        `Imported ${totalAdded} song(s) in order into "${playlistName}"${
          totalFailed > 0 ? ` (${totalFailed} could not be matched)` : ""
        }.`
      );
    } catch {
      setMusicError("Network error occurred while importing file.");
    } finally {
      setIsMusicLoading(false);
    }
  };

  const fetchWelcome = async () => {
    try {
      const res = await fetch(`/api/welcome?guildId=${selectedGuildId}`);
      const data = await res.json();
      if (data.config) {
        setWelcomeEnabled(data.config.enabled);
        setWelcomeChannelId(data.config.channelId || "");
        setWelcomeTitle(data.config.title || "Welcome to {server}!");
        setWelcomeDescription(data.config.description || "Welcome {user}! We are glad to have you here.");
        setWelcomeImageUrl(data.config.imageUrl || "");
        setWelcomeThumbnailUrl(data.config.thumbnailUrl || "");
        setWelcomeWithMemberCount(data.config.withMemberCount ?? true);
      }
      if (data.globalEmbedColor) {
        setGlobalEmbedColor(data.globalEmbedColor);
      }
    } catch (err) {
      console.error("Failed to fetch welcome config:", err);
    }
  };

  const fetchGoodbye = async () => {
    try {
      const res = await fetch(`/api/goodbye?guildId=${selectedGuildId}`);
      const data = await res.json();
      if (data.config) {
        setGoodbyeEnabled(data.config.enabled);
        setGoodbyeChannelId(data.config.channelId || "");
        setGoodbyeTitle(data.config.title || "Goodbye from {server}!");
        setGoodbyeDescription(data.config.description || "Goodbye {user}! We are sad to see you go.");
        setGoodbyeImageUrl(data.config.imageUrl || "");
        setGoodbyeThumbnailUrl(data.config.thumbnailUrl || "");
        setGoodbyeWithMemberCount(data.config.withMemberCount ?? true);
      }
      if (data.globalEmbedColor) {
        setGlobalEmbedColor(data.globalEmbedColor);
      }
    } catch (err) {
      console.error("Failed to fetch goodbye config:", err);
    }
  };

  const fetchWhitelists = async () => {
    setIsLoadingWhitelist(true);
    try {
      const res = await fetch(`/api/whitelist?guildId=${selectedGuildId}`);
      if (res.status === 401) {
        setIsAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setGeneralWhitelist(data.general || []);
        setLinkWhitelist(data.link || []);
        setExeWhitelist(data.exe || []);
        setCommandWhitelist(data.command || []);
        setBotWhitelist(data.bot || []);
      }
    } catch (err) {
      console.error("Failed to fetch whitelists:", err);
    } finally {
      setIsLoadingWhitelist(false);
    }
  };

  const handleModifyWhitelist = async (action: "add" | "delete", listType: "general" | "link" | "exe" | "command" | "bot", userId: string) => {
    setWhitelistError("");
    setWhitelistSuccess("");
    if (action === "add" && !userId) {
      setWhitelistError("Please enter a valid user ID.");
      return;
    }
    try {
      const res = await fetch("/api/whitelist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guildId: selectedGuildId,
          action,
          listType,
          userId,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setGeneralWhitelist(data.general || []);
        setLinkWhitelist(data.link || []);
        setExeWhitelist(data.exe || []);
        setCommandWhitelist(data.command || []);
        setBotWhitelist(data.bot || []);
        setWhitelistSuccess(`Successfully ${action === "add" ? "added user to" : "removed user from"} whitelist!`);
        if (listType === "general") setGeneralInput("");
        if (listType === "link") setLinkInput("");
        if (listType === "exe") setExeInput("");
        if (listType === "command") setCommandInput("");
        if (listType === "bot") setBotInput("");
      } else {
        setWhitelistError(data.error || "Failed to update whitelist.");
      }
    } catch (err) {
      setWhitelistError("Network error occurred.");
    }
  };

  const handleTicketImageUpload = (e: React.ChangeEvent<HTMLInputElement>, target: "image" | "thumbnail") => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setTicketError("Image file must be under 4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (target === "image") {
        setTicketImageError(false);
        setTicketImageUrl(result);
      } else {
        setTicketThumbError(false);
        setTicketThumbnailUrl(result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsTicketSubmit(true);
    setTicketError("");
    setTicketSuccess("");

    try {
      const isEditing = !!editingPanelId && editingPanelId !== "new";
      const panelId = isEditing ? editingPanelId : Math.random().toString(36).substring(2, 10);
      const action = isEditing ? "update" : "create";

      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guildId: selectedGuildId,
          action,
          panelId,
          panelChannelId: ticketPanelChannelId,
          ticketTargetChannelId: ticketTargetChannelId,
          transcriptChannelId: ticketTranscriptChannelId,
          transcriptDmUserId: ticketTranscriptDmUserId,
          managerRoleId: ticketManagerRoleId,
          title: ticketTitle,
          description: ticketDescription,
          categories: ticketCategories,
          dropdownMenus: ticketDropdowns,
          panelType: ticketPanelType,
          dropdownPlaceholder: ticketDropdowns[0]?.placeholder || ticketDropdownPlaceholder,
          buttonLabel: ticketButtonLabel,
          color: ticketColor,
          imageUrl: ticketImageUrl,
          thumbnailUrl: ticketThumbnailUrl,
          footerText: ticketFooterText,
          footerIconUrl: ticketFooterIconUrl,
          authorName: ticketAuthorName,
          authorIconUrl: ticketAuthorIconUrl,
          mentions: ticketMentions,
          welcomeMessage: ticketWelcomeMessage,
          closeBtnLabel: ticketCloseBtnLabel,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setTicketSuccess(data.message || "Ticket panel saved and deployed successfully!");
        if (data.panels) setTicketPanels(data.panels);
        setEditingPanelId(null); // Go back to list view
      } else {
        setTicketError(data.error || "Failed to update ticket configuration.");
      }
    } catch (err) {
      setTicketError("Network error occurred.");
    } finally {
      setIsTicketSubmit(false);
    }
  };

  const handleDeleteTicket = async (panelId: string) => {
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guildId: selectedGuildId,
          action: "delete",
          panelId
        }),
      });

      const data = await res.json();
      if (res.ok && data.panels) {
        setTicketPanels(data.panels);
      } else {
        console.error(data.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadPanelIntoForm = (panel: any) => {
    setEditingPanelId(panel.panelId);
    setTicketPanelChannelId(panel.panelChannelId || "");
    setTicketTargetChannelId(panel.ticketTargetChannelId || "");
    setTicketTranscriptChannelId(panel.transcriptChannelId || "");
    setTicketTranscriptDmUserId(panel.transcriptDmUserId || "");
    setTicketManagerRoleId(panel.managerRoleId || "");
    setTicketTitle(panel.title || "Support Tickets");
    setTicketDescription(panel.description || "Select a product or category below to open a private support ticket.");
    setTicketCategories(panel.categories || []);
    setTicketDropdowns(
      panel.dropdownMenus && panel.dropdownMenus.length > 0
        ? panel.dropdownMenus
        : [
            {
              id: "menu1",
              placeholder: panel.dropdownPlaceholder || "Select a product to open a ticket...",
              options: panel.categories || [],
            },
          ]
    );
    setTicketPanelType(panel.panelType === "buttons" ? "buttons" : "dropdown");
    setTicketDropdownPlaceholder(panel.dropdownPlaceholder || "Select a product to open a ticket...");
    setTicketButtonLabel(panel.buttonLabel || "Create Ticket");
    setTicketColor(panel.color || "#10b981");
    setTicketImageUrl(panel.imageUrl || "");
    setTicketThumbnailUrl(panel.thumbnailUrl || "");
    setTicketFooterText(panel.footerText || "");
    setTicketFooterIconUrl(panel.footerIconUrl || "");
    setTicketAuthorName(panel.authorName || "");
    setTicketAuthorIconUrl(panel.authorIconUrl || "");
    setTicketMentions(panel.mentions || "");
    setTicketWelcomeMessage(panel.welcomeMessage || "");
    setTicketCloseBtnLabel(panel.closeBtnLabel || "");
  };

  const cancelEditPanel = () => {
    setEditingPanelId(null);
  };

  const handleSaveWelcome = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsWelcomeSubmit(true);
    setWelcomeError("");
    setWelcomeSuccess("");

    try {
      const res = await fetch("/api/welcome", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guildId: selectedGuildId,
          config: {
            enabled: welcomeEnabled,
            channelId: welcomeChannelId,
            title: welcomeTitle,
            description: welcomeDescription,
            imageUrl: welcomeImageUrl,
            thumbnailUrl: welcomeThumbnailUrl,
            withMemberCount: welcomeWithMemberCount,
          },
          globalEmbedColor,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setWelcomeSuccess(data.message || "Welcome configuration saved successfully.");
      } else {
        setWelcomeError(data.error || "Failed to update welcome configuration.");
      }
    } catch (err: any) {
      setWelcomeError("An unexpected error occurred");
    } finally {
      setIsWelcomeSubmit(false);
    }
  };

  const handleSaveGoodbye = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGoodbyeSubmit(true);
    setGoodbyeError("");
    setGoodbyeSuccess("");

    try {
      const res = await fetch("/api/goodbye", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guildId: selectedGuildId,
          config: {
            enabled: goodbyeEnabled,
            channelId: goodbyeChannelId,
            title: goodbyeTitle,
            description: goodbyeDescription,
            imageUrl: goodbyeImageUrl,
            thumbnailUrl: goodbyeThumbnailUrl,
            withMemberCount: goodbyeWithMemberCount,
          },
          globalEmbedColor,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setGoodbyeSuccess(data.message || "Goodbye configuration saved successfully.");
      } else {
        setGoodbyeError(data.error || "Failed to update goodbye configuration.");
      }
    } catch (err: any) {
      setGoodbyeError("An unexpected error occurred");
    } finally {
      setIsGoodbyeSubmit(false);
    }
  };

  const handleAddFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setSubmitSuccess("");
    setIsSubmitting(true);

    if (!urlInput || !channelInput) {
      setSubmitError("Please fill in both the YouTube link and select a Discord channel.");
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add",
          guildId: selectedGuildId,
          channelLinkOrId: urlInput,
          discordChannelId: channelInput,
          friendlyName: friendlyNameInput,
          customTitle: customTitleInput,
          customMessage: customMsgInput,
          pingRole: pingRoleInput,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSubmitSuccess("Successfully linked YouTube channel!");
        setUrlInput("");
        setFriendlyNameInput("");
        setFeeds(data.feeds);
      } else {
        setSubmitError(data.error || "Failed to add feed.");
      }
    } catch (err) {
      setSubmitError("Network error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteFeed = async (youtubeChannelId: string) => {
    try {
      const res = await fetch("/api/youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete",
          guildId: selectedGuildId,
          youtubeChannelId,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setFeeds(data.feeds);
      } else {
        alert(data.error || "Failed to delete feed.");
      }
    } catch (err) {
      alert("Network error occurred.");
    }
  };

  const handleSaveVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError("");
    setVerifySuccess("");
    setIsVerifyingSubmit(true);

    if (verifyEnabled && (!verifyChannelId || !verifyRoleId)) {
      setVerifyError("Please specify both a target Channel and a Verified Role if enabled.");
      setIsVerifyingSubmit(false);
      return;
    }

    try {
      const res = await fetch("/api/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guildId: selectedGuildId,
          enabled: verifyEnabled,
          channelId: verifyChannelId,
          roleId: verifyRoleId,
          unverifiedRoleId: verifyUnverifiedRoleId,
          title: verifyTitle,
          description: verifyDescription,
          buttonLabel: verifyButtonLabel,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setVerifySuccess("Verification gate configurations saved and deployed successfully!");
      } else {
        setVerifyError(data.error || "Failed to save verification settings.");
      }
    } catch (err) {
      setVerifyError("Network error occurred.");
    } finally {
      setIsVerifyingSubmit(false);
    }
  };

  // Helper to get friendly channel name by ID
  const getChannelName = (id: string) => {
    const found = guildChannels.find((c) => c.id === id);
    return found ? `#${found.name}` : `ID: ${id}`;
  };

  const selectedGuild = guildsList.find((g) => g.id === selectedGuildId);

  const getGuildIconUrl = (guild: { id: string; icon: string | null }) => {
    if (!guild.icon) return null;
    const ext = guild.icon.startsWith("a_") ? "gif" : "png";
    return `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.${ext}?size=128`;
  };

  const getGuildInitials = (name: string) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "S";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050508]">
      {/* Grid overlay background */}
      <div className="absolute inset-0 bg-grid-cyber opacity-30 pointer-events-none" />

      {/* Decorative Glow Overlays */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-radial-gradient from-red-600/10 to-transparent blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-radial-gradient from-blue-600/10 to-transparent blur-[120px] pointer-events-none" />

      {isAuthenticated === null ? (
        <div className="flex min-h-screen flex-col items-center justify-center relative z-10 px-6">
          <div className="glass-card max-w-md w-full p-8 border border-zinc-800/80 rounded-2xl flex flex-col items-center gap-6 shadow-[0_20px_50px_rgba(0,0,0,0.6)] text-center">
            <div className="relative flex h-16 w-16 items-center justify-center rounded-xl bg-red-600/10 border border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
              <Shield className="h-8 w-8 text-red-500 animate-pulse" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white tracking-wide">CONNECTING TO GHOST NETWORK</h3>
              <p className="text-xs text-zinc-500 tracking-widest uppercase animate-pulse">Authorizing secure node handshake...</p>
            </div>
          </div>
        </div>
      ) : !isAuthenticated ? (
        <div className="flex min-h-screen flex-col items-center justify-center relative z-10 px-6">
          <div className="glass-card max-w-md w-full p-8 border border-zinc-800/85 rounded-2xl space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-red-600/10 border border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.15)]">
                <Lock className="h-6 w-6 text-red-500" />
              </div>
              <div className="space-y-1">
                <h2 className="text-2xl font-black tracking-wider text-white">
                  GHOST <span className="text-red-500">SHIELD</span>
                </h2>
                <p className="text-xs text-zinc-400">
                  {adminExists === null
                    ? "Establishing secure connection..."
                    : adminExists
                    ? "Enter administrative credentials to authorize access"
                    : "Create master administrator credentials to initialize dashboard"}
                </p>
              </div>
            </div>

            {/* While we're still checking if admin exists, show a spinner */}
            {adminExists === null ? (
              <div className="flex justify-center py-4">
                <RefreshCw className="h-6 w-6 text-red-500 animate-spin" />
              </div>
            ) : (
              <>
                {authError && (
                  <div className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                    ⚠️ {authError}
                  </div>
                )}

                {authSuccess && (
                  <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                    ✓ {authSuccess}
                  </div>
                )}

                <form onSubmit={adminExists ? handleLogin : handleRegisterAdmin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Username</label>
                    <input
                      type="text"
                      placeholder={adminExists ? "Your admin username" : "Choose a username"}
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      required
                      disabled={authFormSubmitting}
                      className="w-full bg-[#07070a] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-red-500/50 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Password</label>
                    <input
                      type="password"
                      placeholder="••••••••••••"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      required
                      disabled={authFormSubmitting}
                      className="w-full bg-[#07070a] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-red-500/50 transition-colors"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authFormSubmitting}
                    className="w-full relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-red-600 py-3 text-sm font-bold text-white shadow-lg transition-all duration-300 hover:bg-red-700 disabled:opacity-50 hover:shadow-[0_0_20px_rgba(220,38,38,0.4)] cursor-pointer"
                  >
                    {authFormSubmitting ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <span>{adminExists ? "Authorize Access" : "Initialize Master Account"}</span>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Navigation Header */}
          <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#050508]/85 backdrop-blur-xl">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 py-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-red-500/20 to-rose-600/5 border border-red-500/25 shadow-[0_0_20px_rgba(239,68,68,0.15)]">
                  <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />
                  <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#050508]" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-base sm:text-lg font-black tracking-wider text-white truncate">
                    GHOST <span className="text-red-500">CORP</span>
                  </span>
                  <span className="text-[9px] sm:text-[10px] tracking-widest text-zinc-500 uppercase truncate">
                    Command Console
                  </span>
                </div>
              </div>

              {/* Desktop Server Selector & Invite */}
              <div className="hidden md:flex items-center gap-3">
                {selectedGuildId && guildsList.length > 0 && (
                  <div className="relative flex items-center gap-2 bg-white/[0.04] border border-white/10 rounded-xl px-3 py-1.5 hover:border-white/20 transition-colors">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Server</span>
                    <select
                      value={selectedGuildId || ""}
                      onChange={(e) => setSelectedGuildId(e.target.value)}
                      className="bg-transparent text-white text-sm font-semibold outline-none cursor-pointer max-w-[200px] truncate"
                    >
                      {guildsList.map(g => (
                        <option key={g.id} value={g.id} className="bg-[#0a0a0f] text-white py-1">{g.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                {clientId && (
                  <a
                    href={`https://discord.com/oauth2/authorize?client_id=${clientId}&permissions=8&integration_type=0&scope=bot+applications.commands`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 bg-red-600/10 hover:bg-red-600/20 border border-red-500/30 text-red-400 hover:text-red-300 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Bot</span>
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <span className="hidden lg:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/5 border border-emerald-500/15 text-xs font-mono text-zinc-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-emerald-400 font-semibold">{authUsername}</span>
                </span>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.09] hover:border-white/20 px-3 sm:px-4 py-2 text-xs font-semibold text-zinc-200 transition-all cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5 text-zinc-400 sm:hidden" />
                  <span className="hidden sm:inline">Sign Out</span>
                  <span className="sm:hidden">Exit</span>
                </button>
              </div>
            </div>

            {/* Mobile/Tablet Server Selector Bar */}
            {((selectedGuildId && guildsList.length > 0) || clientId) && (
              <div className="md:hidden border-t border-white/[0.05] px-4 py-2.5 flex items-center justify-between gap-2 bg-black/30">
                {selectedGuildId && guildsList.length > 0 ? (
                  <div className="flex-1 min-w-0 flex items-center gap-2 bg-white/[0.04] border border-white/10 rounded-lg px-2.5 py-1.5">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase shrink-0">Server</span>
                    <select
                      value={selectedGuildId || ""}
                      onChange={(e) => setSelectedGuildId(e.target.value)}
                      className="w-full bg-transparent text-white text-xs font-semibold outline-none cursor-pointer truncate"
                    >
                      {guildsList.map(g => (
                        <option key={g.id} value={g.id} className="bg-[#0a0a0f] text-white">{g.name}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-zinc-400">Select a server below</span>
                )}
                {clientId && (
                  <a
                    href={`https://discord.com/oauth2/authorize?client_id=${clientId}&permissions=8&integration_type=0&scope=bot+applications.commands`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 flex items-center gap-1 bg-red-600/15 border border-red-500/30 text-red-400 px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Bot</span>
                  </a>
                )}
              </div>
            )}
          </header>

      {/* Main Container */}
      <main className="relative z-10 mx-auto max-w-7xl px-3 sm:px-6 py-5 sm:py-8">

        {!selectedGuildId ? (
          /* Server Selection Screen */
          <section className="py-6 sm:py-12 space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-red-400">
                <Shield className="h-3.5 w-3.5" />
                <span>Select Workspace</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
                Choose a Discord Server
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400">
                Select any server below to open its protection, moderation, ticket, and automation panel.
              </p>
            </div>

            {isLoadingGuilds ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <RefreshCw className="h-7 w-7 text-red-500 animate-spin" />
                <p className="text-xs text-zinc-400 uppercase tracking-widest">Loading your servers...</p>
              </div>
            ) : guildsList.length === 0 ? (
              <div className="glass-card max-w-lg mx-auto rounded-2xl p-8 text-center space-y-4">
                <div className="mx-auto h-14 w-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                  <Bot className="h-7 w-7 text-red-400" />
                </div>
                <h3 className="text-lg font-bold text-white">No Servers Found</h3>
                <p className="text-xs sm:text-sm text-zinc-400">
                  Invite the Ghost Corporation bot to your Discord server first, then refresh this page.
                </p>
                {clientId && (
                  <a
                    href={`https://discord.com/oauth2/authorize?client_id=${clientId}&permissions=8&integration_type=0&scope=bot+applications.commands`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    <Plus className="h-4 w-4" /> Add Bot to Server
                  </a>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {guildsList.map((guild) => {
                  const iconUrl = getGuildIconUrl(guild);
                  return (
                    <button
                      key={guild.id}
                      type="button"
                      onClick={() => setSelectedGuildId(guild.id)}
                      className="group glass-card-interactive rounded-2xl p-4 sm:p-5 text-left flex items-center gap-4 cursor-pointer w-full"
                    >
                      {iconUrl ? (
                        <img
                          src={iconUrl}
                          alt={guild.name}
                          className="h-14 w-14 rounded-2xl object-cover border border-white/10 group-hover:border-red-500/40 shrink-0 shadow-lg transition-colors"
                        />
                      ) : (
                        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-zinc-800 to-zinc-900 border border-white/10 group-hover:border-red-500/40 flex items-center justify-center text-base font-black text-white shrink-0 shadow-lg transition-colors">
                          {getGuildInitials(guild.name)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm sm:text-base font-bold text-white truncate group-hover:text-red-400 transition-colors">
                          {guild.name}
                        </h3>
                        <p className="text-[11px] font-mono text-zinc-500 truncate mt-0.5">
                          ID: {guild.id}
                        </p>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 mt-1.5">
                          Open Panel
                          <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
        /* Compact Server Status & Overview Strip */
        <section id="dashboard" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              {selectedGuild && getGuildIconUrl(selectedGuild) ? (
                <img
                  src={getGuildIconUrl(selectedGuild)!}
                  alt={selectedGuild.name}
                  className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl object-cover border border-white/10 shrink-0 shadow-lg"
                />
              ) : selectedGuild ? (
                <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-gradient-to-br from-zinc-800 to-zinc-900 border border-white/10 flex items-center justify-center text-sm sm:text-base font-black text-white shrink-0">
                  {getGuildInitials(selectedGuild.name)}
                </div>
              ) : null}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedGuildId(null)}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300 transition-colors cursor-pointer"
                  >
                    ← All Servers
                  </button>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span className="truncate max-w-[180px] sm:max-w-none">{selectedGuild ? selectedGuild.name : "Connected"}</span>
                  </div>
                </div>
                <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white truncate">
                  Server Control Center
                </h1>
                <p className="mt-0.5 text-xs sm:text-sm text-zinc-400">
                  Configure protection, moderation, tickets, and server automation in real time.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
              <div className="px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.07] text-center">
                <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Tickets</p>
                <p className="text-base sm:text-lg font-extrabold text-emerald-400">{ticketPanels.length}</p>
              </div>
              <div className="px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.07] text-center">
                <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Feeds</p>
                <p className="text-base sm:text-lg font-extrabold text-red-400">{feeds.length}</p>
              </div>
              <div className="px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.07] text-center">
                <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Channels</p>
                <p className="text-base sm:text-lg font-extrabold text-blue-400">{guildChannels.length}</p>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 sm:p-6 lg:p-7">
            {/* Custom Tab Switcher */}
            <div className="flex overflow-x-auto gap-2 border-b border-white/[0.08] pb-4 mb-6 sm:mb-8 no-scrollbar scroll-smooth snap-x">
              {[
                { id: "shield", label: "Ghost Shield", icon: Shield, badge: "DEFENSE", color: "from-red-600 to-rose-600 shadow-red-600/30" },
                { id: "mod", label: "Moderation", icon: Hammer, badge: "AUTO", color: "from-amber-600 to-orange-600 shadow-amber-600/30" },
                { id: "tickets", label: "Tickets", icon: Ticket, badge: "V2", color: "from-emerald-600 to-teal-600 shadow-emerald-600/30" },
                { id: "music", label: "Music", icon: Music, badge: "AUDIO", color: "from-violet-600 to-indigo-600 shadow-violet-600/30" },
                { id: "youtube", label: "YouTube Sync", icon: YoutubeIcon, badge: "LIVE", color: "from-red-600 to-red-700 shadow-red-600/30" },
                { id: "verification", label: "Verification Gate", icon: UserCheck, badge: "CAPTCHA", color: "from-blue-600 to-indigo-600 shadow-blue-600/30" },
                { id: "welcome", label: "Welcome", icon: Sparkles, badge: "EMBED", color: "from-purple-600 to-pink-600 shadow-purple-600/30" },
                { id: "goodbye", label: "Goodbye", icon: Sparkles, badge: "EMBED", color: "from-rose-600 to-red-600 shadow-rose-600/30" },
                { id: "whitelists", label: "Whitelists", icon: Users, badge: "SOVEREIGN", color: "from-cyan-600 to-blue-600 shadow-cyan-600/30" },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`relative flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-bold transition-all duration-300 whitespace-nowrap cursor-pointer ${
                      isActive
                        ? `bg-gradient-to-r ${tab.color} text-white shadow-lg border border-white/20 scale-[1.02]`
                        : "bg-white/[0.03] text-zinc-400 border border-white/5 hover:text-white hover:bg-white/[0.08] hover:border-white/10"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? "text-white animate-pulse" : "text-zinc-400"}`} />
                    <span>{tab.label}</span>
                    <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                      isActive ? "bg-black/40 text-white/90" : "bg-white/5 text-zinc-500"
                    }`}>
                      {tab.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* TAB CONTENT: GHOST SHIELD */}
            {activeTab === "shield" && (
              <div className="space-y-6">
                {shieldError && (
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                    ⚠️ {shieldError}
                  </div>
                )}
                {shieldSuccess && (
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                    ✓ {shieldSuccess}
                  </div>
                )}
                
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="p-5 rounded-xl border border-white/5 bg-white/5">
                    <h3 className="font-bold text-white flex items-center gap-2">
                      <Shield className="h-4 w-4 text-red-500" />
                      <span>Security Mode</span>
                    </h3>
                    <p className="text-xs text-zinc-400 mt-2">Configure aggressive auto-response actions for malicious scripts and mass logins.</p>
                    <div className="mt-4 flex gap-2 flex-wrap">
                      {["LOW", "MEDIUM", "HIGH", "MILITARY"].map((lvl) => (
                        <button
                          key={lvl}
                          onClick={() => setShieldSecurityLevel(lvl as any)}
                          className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                            shieldSecurityLevel === lvl
                              ? "bg-red-500/20 text-red-400 border border-red-500/30"
                              : "bg-white/5 text-zinc-500 hover:text-white"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-5 rounded-xl border border-white/5 bg-white/5">
                    <h3 className="font-bold text-white flex items-center gap-2">
                      <Zap className="h-4 w-4 text-amber-500" />
                      <span>Active Systems</span>
                    </h3>
                    <div className="mt-3 space-y-3 text-xs text-zinc-300">
                      <div className="flex justify-between items-center">
                        <span>Anti-Spam Filter</span>
                        <button onClick={() => setShieldAntiSpam(!shieldAntiSpam)} className={`px-2 py-1 rounded font-bold ${shieldAntiSpam ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>
                          {shieldAntiSpam ? "ENABLED" : "DISABLED"}
                        </button>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Anti-Invite Blocker</span>
                        <button onClick={() => setShieldAntiInvite(!shieldAntiInvite)} className={`px-2 py-1 rounded font-bold ${shieldAntiInvite ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>
                          {shieldAntiInvite ? "ENABLED" : "DISABLED"}
                        </button>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Anti-Link Blocker</span>
                        <button onClick={() => setShieldAntiLink(!shieldAntiLink)} className={`px-2 py-1 rounded font-bold ${shieldAntiLink ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>
                          {shieldAntiLink ? "ENABLED" : "DISABLED"}
                        </button>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 pt-1">
                        <span>Mass-Nuke Protection</span>
                        <div className="flex gap-2 items-center justify-between sm:justify-end">
                          <select 
                            value={shieldAntiNukePunishment}
                            onChange={(e) => setShieldAntiNukePunishment(e.target.value as any)}
                            className="bg-black border border-zinc-800 rounded px-2 py-1 text-xs sm:text-sm outline-none focus:border-zinc-700 text-white"
                          >
                            <option value="STRIP_ROLES">Strip Roles</option>
                            <option value="KICK">Kick</option>
                            <option value="BAN">Ban</option>
                          </select>
                          <button onClick={() => setShieldAntiNuke(!shieldAntiNuke)} className={`px-2 py-1 rounded font-bold ${shieldAntiNuke ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>
                            {shieldAntiNuke ? "ENABLED" : "DISABLED"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-2 p-4 sm:p-5 rounded-xl border border-amber-500/20 bg-amber-500/5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-white flex items-center gap-2">
                        <span className="text-amber-400">🔞</span>
                        <span>Account Age Gate</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">NEW</span>
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1">
                        Automatically kick members whose Discord account is younger than the minimum age you set.
                      </p>
                    </div>
                    <button
                      onClick={() => setAgeGateEnabled(!ageGateEnabled)}
                      className={`self-start sm:self-auto shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        ageGateEnabled
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                          : "bg-zinc-800 text-zinc-400 border border-zinc-700"
                      }`}
                    >
                      {ageGateEnabled ? "ENABLED" : "DISABLED"}
                    </button>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex-1 space-y-1.5">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                        Minimum Account Age (days)
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        <input
                          type="number"
                          min={1}
                          max={365}
                          value={ageGateMinDays}
                          onChange={(e) => setAgeGateMinDays(Math.max(1, Math.min(365, parseInt(e.target.value) || 1)))}
                          disabled={!ageGateEnabled}
                          className="w-28 bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50 disabled:opacity-40"
                        />
                        <span className="text-xs text-zinc-500">
                          = <span className="text-amber-400 font-bold">{ageGateMinDays * 24}h</span>
                          {" "}· accounts younger than this will be kicked on join
                        </span>
                      </div>
                    </div>
                  </div>

                  {ageGateError && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                      ⚠️ {ageGateError}
                    </div>
                  )}
                  {ageGateSuccess && (
                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                      ✓ {ageGateSuccess}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      onClick={() => handleSaveAgeGate()}
                      disabled={isAgeGateSubmit}
                      className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50 text-sm"
                    >
                      {isAgeGateSubmit ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                      Save Age Gate
                    </button>
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    onClick={handleSaveShield}
                    disabled={isShieldSubmit}
                    className="px-6 py-2 bg-white text-black font-bold rounded-lg hover:bg-zinc-200 transition-colors flex items-center gap-2 disabled:opacity-50"
                  >
                    {isShieldSubmit ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    Deploy Security Profile
                  </button>
                </div>
              </div>
            )}


            {/* TAB CONTENT: MODERATION */}
            {activeTab === "mod" && (
              <div className="space-y-6">
                {spamFilterError && (
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                    ⚠️ {spamFilterError}
                  </div>
                )}
                {spamFilterSuccess && (
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                    ✓ {spamFilterSuccess}
                  </div>
                )}

                <div className="p-4 sm:p-5 rounded-xl border border-white/5 bg-white/5 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-white flex items-center gap-2">
                        <Hammer className="h-4 w-4 text-amber-500" />
                        <span>Keyword Spam Filter</span>
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1">Delete messages containing bad words and punish repeat offenders.</p>
                    </div>
                    <button
                      onClick={() => setSpamFilterEnabled(!spamFilterEnabled)}
                      className={`self-start sm:self-auto shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        spamFilterEnabled
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                          : "bg-zinc-800 text-zinc-400 border border-zinc-700"
                      }`}
                    >
                      {spamFilterEnabled ? "ENABLED" : "DISABLED"}
                    </button>
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Restricted Keywords</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        id="new-keyword-input"
                        placeholder="Add a word (e.g. badword)"
                        className="flex-1 bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500/50"
                        disabled={!spamFilterEnabled}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const val = e.currentTarget.value.trim().toLowerCase();
                            if (val && !spamKeywords.includes(val)) {
                              setSpamKeywords([...spamKeywords, val]);
                            }
                            e.currentTarget.value = "";
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const input = document.getElementById("new-keyword-input") as HTMLInputElement;
                          const val = input.value.trim().toLowerCase();
                          if (val && !spamKeywords.includes(val)) {
                            setSpamKeywords([...spamKeywords, val]);
                          }
                          input.value = "";
                        }}
                        disabled={!spamFilterEnabled}
                        className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg transition-colors disabled:opacity-50"
                      >
                        Add
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {spamKeywords.map(kw => (
                        <div key={kw} className="flex items-center gap-1.5 bg-black/40 border border-white/10 px-3 py-1.5 rounded-lg text-sm text-zinc-300">
                          <span>{kw}</span>
                          <button
                            type="button"
                            onClick={() => setSpamKeywords(spamKeywords.filter(k => k !== kw))}
                            className="text-zinc-500 hover:text-red-400 transition-colors"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                      {spamKeywords.length === 0 && (
                        <span className="text-xs text-zinc-500 italic">No keywords added yet.</span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 pt-4 border-t border-white/5">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Max Offenses</label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={spamMaxLimit}
                        onChange={(e) => setSpamMaxLimit(parseInt(e.target.value) || 1)}
                        disabled={!spamFilterEnabled}
                        className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500/50 disabled:opacity-50"
                      />
                      <p className="text-[10px] text-zinc-500">Number of deleted messages before punishment.</p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Punishment Action</label>
                      <select
                        value={spamPunishment}
                        onChange={(e) => setSpamPunishment(e.target.value as any)}
                        disabled={!spamFilterEnabled}
                        className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500/50 disabled:opacity-50"
                      >
                        <option value="WARN">Warn Only</option>
                        <option value="MUTE">Timeout (1 Hour)</option>
                        <option value="KICK">Kick</option>
                        <option value="BAN">Ban</option>
                      </select>
                      <p className="text-[10px] text-zinc-500">Action taken when max offenses is reached.</p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleSaveSpamFilter}
                    disabled={isSpamFilterSubmit}
                    className="px-6 py-2.5 bg-white text-black font-bold rounded-lg hover:bg-zinc-200 transition-colors flex items-center gap-2 disabled:opacity-50"
                  >
                    {isSpamFilterSubmit ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    Save Moderation Profile
                  </button>
                </div>
              </div>
            )}

            {/* TAB CONTENT: TICKETS */}
            {activeTab === "tickets" && (
              <div className="space-y-8">
                {ticketError && (
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                    ⚠️ {ticketError}
                  </div>
                )}
                {ticketSuccess && (
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                    ✓ {ticketSuccess}
                  </div>
                )}

                <div className="grid gap-8 lg:grid-cols-12">
                  {/* Form config panel */}
                  <div className="lg:col-span-7 space-y-5">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Ticket size={18} className="text-emerald-400" />
                      Support Ticket Config
                    </h3>
                    
                    {!editingPanelId && ticketPanels.length === 0 ? (
                      <div className="p-8 text-center bg-black/50 border border-white/5 rounded-2xl">
                        <Ticket size={48} className="mx-auto text-zinc-600 mb-4" />
                        <h4 className="text-white font-semibold mb-2">No Ticket Panels</h4>
                        <p className="text-sm text-zinc-400 mb-6 max-w-md mx-auto">Create a ticket panel to allow your users to open private support threads directly in your server.</p>
                        <button
                          onClick={() => setEditingPanelId("new")}
                          className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-lg transition-all"
                        >
                          Create First Panel
                        </button>
                      </div>
                    ) : !editingPanelId ? (
                      <div className="space-y-4">
                        <div className="flex justify-between items-center mb-6">
                          <h3 className="text-sm font-semibold text-zinc-300">Published Panels ({ticketPanels.length})</h3>
                          <button
                            onClick={() => {
                              // Reset form fields for new panel
                              setTicketPanelChannelId("");
                              setTicketTargetChannelId("");
                              setTicketTranscriptChannelId("");
                              setTicketTranscriptDmUserId("");
                              setTicketManagerRoleId("");
                              setTicketTitle("Support Tickets");
                              setTicketDescription("Select a product or category below to open a private support ticket.");
                              setTicketCategories([]);
                              setTicketDropdowns([{ id: "menu1", placeholder: "Select a product to open a ticket...", options: [] }]);
                              setTicketPanelType("dropdown");
                              setTicketDropdownPlaceholder("Select a product to open a ticket...");
                              setTicketButtonLabel("Create Ticket");
                              setTicketColor("#10b981");
                              setTicketImageUrl("");
                              setTicketThumbnailUrl("");
                              setTicketFooterText("");
                              setTicketFooterIconUrl("");
                              setTicketAuthorName("");
                              setTicketAuthorIconUrl("");
                              setTicketMentions("");
                              setEditingPanelId("new");
                            }}
                            className="px-4 py-2 bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 text-xs font-semibold rounded-lg transition-all flex items-center gap-2"
                          >
                            <Plus size={14} /> Add New Panel
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {ticketPanels.map((panel) => {
                            const channel = guildChannels.find(c => c.id === panel.panelChannelId);
                            return (
                              <div key={panel.panelId} className="p-4 bg-black/40 border border-white/5 rounded-xl hover:border-white/10 transition-all flex flex-col justify-between">
                                <div>
                                  <div className="flex items-center gap-2 mb-2">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                    <h4 className="font-semibold text-white truncate">{panel.title}</h4>
                                  </div>
                                  <p className="text-xs text-zinc-400 mb-4 truncate">
                                    Channel: <span className="text-emerald-400 font-medium">#{channel?.name || "Unknown"}</span>
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 mt-auto pt-4 border-t border-white/5">
                                  <button
                                    onClick={() => loadPanelIntoForm(panel)}
                                    className="flex-1 py-1.5 bg-white/5 hover:bg-white/10 text-white text-xs font-medium rounded transition-colors"
                                  >
                                    Edit Panel
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (confirm("Are you sure you want to delete this panel? The message on Discord will also be deleted.")) {
                                        handleDeleteTicket(panel.panelId);
                                      }
                                    }}
                                    className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium rounded transition-colors"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                    <form onSubmit={handleSaveTicket} className="p-5 sm:p-6 rounded-2xl border border-white/5 bg-[#0a0a0a] shadow-xl space-y-5">
                      <div className="flex items-center justify-between pb-4 border-b border-white/5">
                        <div className="space-y-1">
                          <label className="text-sm font-semibold text-white">{editingPanelId === "new" ? "Create Ticket Panel" : "Edit Ticket Panel"}</label>
                          <p className="text-xs text-zinc-500">Configure your ticket embed and categories.</p>
                        </div>
                        <button
                          type="button"
                          onClick={cancelEditPanel}
                          className="px-3 py-1.5 text-xs text-zinc-400 hover:text-white bg-white/5 rounded transition-colors"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="space-y-4 pt-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-zinc-300">Ticket Panel Channel</label>
                          <select
                            value={ticketPanelChannelId}
                            onChange={(e) => setTicketPanelChannelId(e.target.value)}
                            className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                          >
                            <option value="">Select a channel...</option>
                            {guildChannels.map((c) => (
                              <option key={c.id} value={c.id}>
                                #{c.name}
                              </option>
                            ))}
                          </select>
                          <p className="text-[10px] text-zinc-500">The public channel where the &apos;Create Ticket&apos; button will be deployed.</p>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-zinc-300">Target Ticket Category</label>
                          <select
                            value={ticketTargetChannelId}
                            onChange={(e) => setTicketTargetChannelId(e.target.value)}
                            className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                          >
                            <option value="">Select a category...</option>
                            {guildCategories.map((c) => (
                              <option key={c.id} value={c.id}>
                                📁 {c.name}
                              </option>
                            ))}
                          </select>
                          <p className="text-[10px] text-zinc-500">The Discord category where private ticket channels will be created (visible only to the ticket creator and staff).</p>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-zinc-300">Ticket Transcript Channel (Permanent Archive)</label>
                          <select
                            value={ticketTranscriptChannelId}
                            onChange={(e) => setTicketTranscriptChannelId(e.target.value)}
                            className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                          >
                            <option value="">None (Do not save transcripts)</option>
                            {guildChannels.map((c) => (
                              <option key={c.id} value={c.id}>
                                #{c.name}
                              </option>
                            ))}
                          </select>
                          <p className="text-[10px] text-zinc-500">Closed ticket transcripts are saved forever here. Only the Ticket Manager Role and Admins can view this channel.</p>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-zinc-300">Allocated Transcript DM User ID (Optional)</label>
                          <input
                            type="text"
                            placeholder="Discord User ID (e.g. 123456789012345678)"
                            value={ticketTranscriptDmUserId}
                            onChange={(e) => setTicketTranscriptDmUserId(e.target.value)}
                            className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                          />
                          <p className="text-[10px] text-zinc-500">Ticket transcripts are sent to the ticket creator&apos;s DM and (if set) also to this allocated user&apos;s DM before the channel is deleted.</p>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-zinc-300">Ticket Manager Role</label>
                          <select
                            value={ticketManagerRoleId}
                            onChange={(e) => setTicketManagerRoleId(e.target.value)}
                            className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                          >
                            <option value="">None (Admins only)</option>
                            {guildRoles.map((r) => (
                              <option key={r.id} value={r.id}>
                                @{r.name}
                              </option>
                            ))}
                          </select>
                          <p className="text-[10px] text-zinc-500">This role will be able to manage, review, chat, and close tickets.</p>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-zinc-300">Panel Interaction Style</label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setTicketPanelType("dropdown")}
                              className={`py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                                ticketPanelType === "dropdown"
                                  ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                                  : "bg-black/40 border-white/10 text-zinc-400 hover:text-white"
                              }`}
                            >
                              🛒 Dropdown Menu (Products)
                            </button>
                            <button
                              type="button"
                              onClick={() => setTicketPanelType("buttons")}
                              className={`py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                                ticketPanelType === "buttons"
                                  ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                                  : "bg-black/40 border-white/10 text-zinc-400 hover:text-white"
                              }`}
                            >
                              🎫 Buttons
                            </button>
                          </div>
                          <p className="text-[10px] text-zinc-500">
                            {ticketPanelType === "dropdown"
                              ? "Users pick a product from a dropdown menu in your ticket channel to open a private ticket."
                              : "Users click a button on the panel to open a private ticket."}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Panel Title</label>
                            <input 
                              type="text" 
                              value={ticketTitle}
                              onChange={(e) => setTicketTitle(e.target.value)}
                              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                            />
                          </div>
                          {ticketPanelType === "buttons" && (
                            <div className="space-y-1.5">
                              <label className="text-xs font-semibold text-zinc-300">Button Label</label>
                              <input 
                                type="text" 
                                value={ticketButtonLabel}
                                onChange={(e) => setTicketButtonLabel(e.target.value)}
                                className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                              />
                            </div>
                          )}
                        </div>

                        {ticketPanelType === "dropdown" ? (
                          <div className="space-y-4 pt-2">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <label className="text-xs font-semibold text-zinc-300">Dropdown Bars ({ticketDropdowns.length}/10)</label>
                                <p className="text-[10px] text-zinc-500">Add up to 10 dropdown bars in a single ticket panel (up to 25 products per dropdown).</p>
                              </div>
                              {ticketDropdowns.length < 10 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setTicketDropdowns([
                                      ...ticketDropdowns,
                                      {
                                        id: `menu${Date.now().toString(36)}`,
                                        placeholder: `Select a product (Menu #${ticketDropdowns.length + 1})...`,
                                        options: [],
                                      },
                                    ])
                                  }
                                  className="shrink-0 px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Add Dropdown Bar
                                </button>
                              )}
                            </div>

                            <div className="space-y-3">
                              {ticketDropdowns.map((menu, mIdx) => (
                                <div key={menu.id} className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-3">
                                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded shrink-0 self-start sm:self-auto">
                                      Bar #{mIdx + 1}
                                    </span>
                                    <input
                                      type="text"
                                      placeholder="Dropdown placeholder (e.g. Select a product...)"
                                      value={menu.placeholder}
                                      onChange={(e) => {
                                        const next = [...ticketDropdowns];
                                        next[mIdx] = { ...next[mIdx], placeholder: e.target.value };
                                        setTicketDropdowns(next);
                                      }}
                                      className="flex-1 bg-black/50 border border-white/10 rounded-lg px-3 py-1.5 text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                                    />
                                    {ticketDropdowns.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => setTicketDropdowns(ticketDropdowns.filter((_, i) => i !== mIdx))}
                                        className="self-end sm:self-auto p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                                        title="Remove dropdown bar"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    )}
                                  </div>

                                  <div className="space-y-2 pl-0 sm:pl-2 border-l-0 sm:border-l border-white/10">
                                    {menu.options.map((opt, oIdx) => (
                                      <div key={opt.id} className="flex flex-col sm:flex-row gap-2 sm:items-center bg-black/50 p-2 rounded-lg border border-white/5">
                                        <input
                                          type="text"
                                          placeholder="Product Name (e.g. VIP)"
                                          value={opt.name}
                                          onChange={(e) => {
                                            const next = [...ticketDropdowns];
                                            const opts = [...next[mIdx].options];
                                            opts[oIdx] = { ...opts[oIdx], name: e.target.value };
                                            next[mIdx] = { ...next[mIdx], options: opts };
                                            setTicketDropdowns(next);
                                          }}
                                          className="sm:w-1/3 bg-transparent border-b sm:border-b-0 sm:border-r border-white/10 pb-1.5 sm:pb-0 sm:pr-2 text-xs sm:text-sm text-white focus:outline-none placeholder-zinc-600"
                                        />
                                        <input
                                          type="text"
                                          placeholder="Dropdown Label (e.g. VIP - $10)"
                                          value={opt.buttonLabel}
                                          onChange={(e) => {
                                            const next = [...ticketDropdowns];
                                            const opts = [...next[mIdx].options];
                                            opts[oIdx] = { ...opts[oIdx], buttonLabel: e.target.value };
                                            next[mIdx] = { ...next[mIdx], options: opts };
                                            setTicketDropdowns(next);
                                          }}
                                          className="flex-1 bg-transparent border-b sm:border-b-0 sm:border-r border-white/10 pb-1.5 sm:pb-0 sm:pr-2 text-xs sm:text-sm text-white focus:outline-none placeholder-zinc-600"
                                        />
                                        <input
                                          type="text"
                                          placeholder="Short description (optional)"
                                          value={opt.description || ""}
                                          onChange={(e) => {
                                            const next = [...ticketDropdowns];
                                            const opts = [...next[mIdx].options];
                                            opts[oIdx] = { ...opts[oIdx], description: e.target.value };
                                            next[mIdx] = { ...next[mIdx], options: opts };
                                            setTicketDropdowns(next);
                                          }}
                                          className="flex-1 bg-transparent border-none text-xs text-zinc-300 focus:outline-none placeholder-zinc-600"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const next = [...ticketDropdowns];
                                            next[mIdx] = {
                                              ...next[mIdx],
                                              options: next[mIdx].options.filter((_, i) => i !== oIdx),
                                            };
                                            setTicketDropdowns(next);
                                          }}
                                          className="self-end sm:self-auto p-1 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    ))}
                                    {menu.options.length < 25 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = [...ticketDropdowns];
                                          next[mIdx] = {
                                            ...next[mIdx],
                                            options: [
                                              ...next[mIdx].options,
                                              {
                                                id: Math.random().toString(36).substring(7),
                                                name: "New Product",
                                                buttonLabel: "New Product",
                                                description: "",
                                              },
                                            ],
                                          };
                                          setTicketDropdowns(next);
                                        }}
                                        className="w-full py-1.5 border border-dashed border-white/15 rounded-lg text-[11px] font-bold text-zinc-400 hover:text-white hover:border-white/30 hover:bg-white/5 transition-all flex items-center justify-center gap-1.5"
                                      >
                                        <Plus className="h-3 w-3" /> Add Product to Bar #{mIdx + 1}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3 pt-2">
                            <label className="text-xs font-semibold text-zinc-300">Ticket Categories (Max 5)</label>
                            <div className="space-y-2">
                              {ticketCategories.map((cat, idx) => (
                                <div key={cat.id} className="flex flex-col sm:flex-row gap-2 sm:items-center bg-black/50 p-2.5 rounded-lg border border-white/5">
                                  <input
                                    type="text"
                                    placeholder="Category Name (e.g. Support)"
                                    value={cat.name}
                                    onChange={(e) => {
                                      const newCats = [...ticketCategories];
                                      newCats[idx].name = e.target.value;
                                      setTicketCategories(newCats);
                                    }}
                                    className="sm:w-1/3 bg-transparent border-b sm:border-b-0 sm:border-r border-white/10 pb-1.5 sm:pb-0 sm:pr-2 text-sm text-white focus:outline-none placeholder-zinc-600"
                                  />
                                  <input
                                    type="text"
                                    placeholder="Button Label"
                                    value={cat.buttonLabel}
                                    onChange={(e) => {
                                      const newCats = [...ticketCategories];
                                      newCats[idx].buttonLabel = e.target.value;
                                      setTicketCategories(newCats);
                                    }}
                                    className="flex-1 bg-transparent border-none text-sm text-white focus:outline-none placeholder-zinc-600"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setTicketCategories(ticketCategories.filter((c) => c.id !== cat.id))}
                                    className="self-end sm:self-auto p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              ))}
                              {ticketCategories.length < 5 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setTicketCategories([
                                      ...ticketCategories,
                                      { id: Math.random().toString(36).substring(7), name: "New Category", buttonLabel: "Create Ticket", description: "" },
                                    ])
                                  }
                                  className="w-full py-2 border border-dashed border-white/20 rounded-lg text-xs font-bold text-zinc-400 hover:text-white hover:border-white/40 hover:bg-white/5 transition-all flex items-center justify-center gap-2"
                                >
                                  <Plus className="h-3 w-3" /> Add Category
                                </button>
                              )}
                            </div>
                            {ticketCategories.length === 0 && (
                              <p className="text-[10px] text-amber-500">No categories defined. A default button will be used.</p>
                            )}
                          </div>
                        )}

                        <div className="space-y-1.5 pt-2">
                          <label className="text-xs font-semibold text-zinc-300">Panel Description</label>
                          <textarea 
                            rows={3}
                            value={ticketDescription}
                            onChange={(e) => setTicketDescription(e.target.value)}
                            className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Embed Color (Hex)</label>
                            <div className="flex gap-2">
                              <input 
                                type="color" 
                                value={ticketColor.startsWith('#') ? ticketColor : `#${ticketColor}`}
                                onChange={(e) => setTicketColor(e.target.value)}
                                className="w-10 h-10 rounded-lg cursor-pointer bg-black/50 border border-white/10 p-0.5"
                              />
                              <input 
                                type="text" 
                                value={ticketColor}
                                onChange={(e) => setTicketColor(e.target.value)}
                                className="flex-1 bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                              />
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Thumbnail URL or Upload</label>
                            <div className="flex gap-2">
                              <input 
                                type="text" 
                                placeholder="https://... (direct image link)"
                                value={ticketThumbnailUrl.startsWith("data:image/") ? "Uploaded image attached" : ticketThumbnailUrl}
                                onChange={(e) => {
                                  setTicketThumbError(false);
                                  setTicketThumbnailUrl(e.target.value);
                                }}
                                className="flex-1 min-w-0 bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                              />
                              <label className="shrink-0 px-3 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-semibold text-zinc-200 cursor-pointer flex items-center">
                                Upload
                                <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="hidden" onChange={(e) => handleTicketImageUpload(e, "thumbnail")} />
                              </label>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-zinc-300">Large Image URL or Upload</label>
                          <div className="flex gap-2">
                            <input 
                              type="text" 
                              placeholder="https://... (direct .png/.jpg/.gif/.webp link)"
                              value={ticketImageUrl.startsWith("data:image/") ? "Uploaded image attached" : ticketImageUrl}
                              onChange={(e) => {
                                setTicketImageError(false);
                                setTicketImageUrl(e.target.value);
                              }}
                              className="flex-1 min-w-0 bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                            />
                            <label className="shrink-0 px-3 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-semibold text-zinc-200 cursor-pointer flex items-center">
                              Upload
                              <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="hidden" onChange={(e) => handleTicketImageUpload(e, "image")} />
                            </label>
                            {ticketImageUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTicketImageUrl("");
                                  setTicketImageError(false);
                                }}
                                className="shrink-0 px-2.5 py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-lg text-xs text-red-400"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                          {ticketImageError && (
                            <p className="text-[11px] text-amber-400">
                              ⚠️ That URL could not load as an image. Paste a direct image link (ending in .png, .jpg, .gif, .webp) or click <strong>Upload</strong> to attach an image file directly.
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Author Name</label>
                            <input 
                              type="text" 
                              value={ticketAuthorName}
                              onChange={(e) => setTicketAuthorName(e.target.value)}
                              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Author Icon URL</label>
                            <input 
                              type="text" 
                              placeholder="https://..."
                              value={ticketAuthorIconUrl}
                              onChange={(e) => setTicketAuthorIconUrl(e.target.value)}
                              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Footer Text</label>
                            <input 
                              type="text" 
                              value={ticketFooterText}
                              onChange={(e) => setTicketFooterText(e.target.value)}
                              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Footer Icon URL</label>
                            <input 
                              type="text" 
                              placeholder="https://..."
                              value={ticketFooterIconUrl}
                              onChange={(e) => setTicketFooterIconUrl(e.target.value)}
                              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                            />
                          </div>
                        </div>
                        
                        <div className="space-y-1.5 pt-2 border-t border-white/5 mt-2">
                          <label className="text-xs font-semibold text-zinc-300">Auto-Mention on Ticket Open</label>
                          <input 
                            type="text" 
                            placeholder="Role ID, @everyone, or @here"
                            value={ticketMentions}
                            onChange={(e) => setTicketMentions(e.target.value)}
                            className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                          />
                          <p className="text-[10px] text-zinc-500">Enter a Role ID (e.g. <code className="text-emerald-400">987654321</code>), <code className="text-emerald-400">@everyone</code>, or <code className="text-emerald-400">@here</code>. Leave blank to disable.</p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/5 mt-2">
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Close Ticket Button Label</label>
                            <input 
                              type="text" 
                              placeholder="Close Ticket"
                              value={ticketCloseBtnLabel}
                              onChange={(e) => setTicketCloseBtnLabel(e.target.value)}
                              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                            />
                            <p className="text-[10px] text-zinc-500">Label on the 🔒 button inside the ticket channel.</p>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Ticket Welcome Title</label>
                            <input 
                              type="text" 
                              placeholder="🎫 Support Ticket Created"
                              value=""
                              disabled
                              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-zinc-600 focus:outline-none cursor-not-allowed"
                            />
                            <p className="text-[10px] text-zinc-600">Auto-set from category name.</p>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-zinc-300">Thread Welcome Message</label>
                          <textarea
                            rows={3}
                            placeholder={`Welcome, {user}! Please describe your issue and a staff member will assist you shortly.`}
                            value={ticketWelcomeMessage}
                            onChange={(e) => setTicketWelcomeMessage(e.target.value)}
                            className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none"
                          />
                          <p className="text-[10px] text-zinc-500">Shown inside the private ticket thread. Use <code className="text-emerald-400">{'{user}'}</code> to mention the member, <code className="text-emerald-400">{'{username}'}</code> for their name.</p>
                        </div>
                      </div>

                      <div className="pt-4 flex justify-end">
                        <button
                          type="submit"
                          disabled={isTicketSubmit}
                          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-all"
                        >
                          {isTicketSubmit ? "Saving..." : (editingPanelId === "new" ? "Create & Deploy Panel" : "Save & Update Panel")}
                        </button>
                      </div>
                    </form>
                    )}
                  </div>

                  {/* Preview Panel */}
                  <div className="lg:col-span-5 space-y-4">
                    <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Discord Preview</h4>
                    <div className="p-4 rounded-xl bg-[#313338] border border-[#1e1f22] shadow-2xl relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: ticketColor || "#10b981" }}></div>
                      <div className="pl-3 space-y-3">
                        
                        {/* Author */}
                        {(ticketAuthorName || ticketAuthorIconUrl) && (
                          <div className="flex items-center gap-2">
                            {ticketAuthorIconUrl && (
                              <img src={ticketAuthorIconUrl} alt="Author Icon" className="w-6 h-6 rounded-full object-cover" />
                            )}
                            {ticketAuthorName && <span className="text-sm font-semibold text-white">{ticketAuthorName}</span>}
                          </div>
                        )}

                        <div className="flex gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white text-base">{ticketTitle || "Support Tickets"}</span>
                            </div>
                            <p className="text-sm text-[#dbdee1] whitespace-pre-wrap leading-snug">
                              {ticketDescription || "Click the button below to open a private support ticket."}
                            </p>
                          </div>
                          
                          {/* Thumbnail */}
                          {ticketThumbnailUrl && !ticketThumbError && (
                            <div className="shrink-0">
                              <img
                                src={ticketThumbnailUrl}
                                alt="Thumbnail"
                                onError={() => setTicketThumbError(true)}
                                className="w-20 h-20 rounded-lg object-cover"
                              />
                            </div>
                          )}
                        </div>

                        {/* Large Image */}
                        {ticketImageUrl && (
                          <div className="mt-2 rounded-lg overflow-hidden border border-[#1e1f22]">
                            {ticketImageError ? (
                              <div className="p-3 bg-amber-500/10 text-amber-300 text-xs">
                                ⚠️ Invalid or non-direct image URL — use a direct image link or click Upload.
                              </div>
                            ) : (
                              <img
                                src={ticketImageUrl}
                                alt="Embed Image"
                                onError={() => setTicketImageError(true)}
                                className="w-full max-h-64 object-cover"
                              />
                            )}
                          </div>
                        )}

                        {/* Footer */}
                        {(ticketFooterText || ticketFooterIconUrl) && (
                          <div className="flex items-center gap-2 mt-2 pt-2 text-xs text-zinc-400">
                            {ticketFooterIconUrl && (
                              <img src={ticketFooterIconUrl} alt="Footer Icon" className="w-5 h-5 rounded-full object-cover" />
                            )}
                            {ticketFooterText && <span>{ticketFooterText}</span>}
                          </div>
                        )}

                        <div className="mt-4 pt-2">
                          {ticketPanelType === "dropdown" ? (
                            <div className="space-y-2">
                              {ticketDropdowns.map((menu, idx) => (
                                <div key={menu.id} className="w-full px-3 py-2 bg-[#1e1f22] border border-[#3f4147] rounded text-xs text-[#949ba4] flex items-center justify-between gap-2">
                                  <span className="truncate">{menu.placeholder || `Select a product (Menu #${idx + 1})...`}</span>
                                  <span className="text-[10px] text-zinc-500 shrink-0">{menu.options.length} items ▾</span>
                                </div>
                              ))}
                              {ticketDropdowns.length > 5 && (
                                <p className="text-[10px] text-amber-400/80 pt-1">
                                  Bars 6–{ticketDropdowns.length} are posted seamlessly right below as a continuation message (Discord limit: 5 bars/message).
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {ticketCategories.length > 0 ? (
                                ticketCategories.map((cat) => (
                                  <button key={cat.id} disabled className="px-4 py-1.5 bg-[#5865F2] text-white text-sm font-medium rounded opacity-90 cursor-not-allowed flex items-center gap-2">
                                    🎫 {cat.buttonLabel || "Create Ticket"}
                                  </button>
                                ))
                              ) : (
                                <button disabled className="px-4 py-1.5 bg-[#5865F2] text-white text-sm font-medium rounded opacity-90 cursor-not-allowed flex items-center gap-2">
                                  🎫 {ticketButtonLabel || "Create Ticket"}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="pt-4 px-2 space-y-2 text-xs text-zinc-500">
                      <p>✨ When you click Save & Deploy, the bot will post this exact embed to the designated Panel Channel.</p>
                      <p>🔒 Tickets created will only be visible to the user who clicked the button and server administrators.</p>
                    </div>

                    {/* Ticket Channel Preview */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mt-4">Ticket Channel Preview</h4>
                      <div className="p-4 rounded-xl bg-[#313338] border border-[#1e1f22] shadow-xl">
                        <div className="flex items-start gap-2 mb-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold text-white shrink-0">G</div>
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-white">GHOST 24/7</span>
                              <span className="text-[10px] bg-indigo-500 text-white px-1.5 py-0.5 rounded font-bold">APP</span>
                            </div>
                            <div className="text-xs text-[#949ba4]">@YourUsername</div>
                            <div className="ml-0 pl-3 border-l-2 rounded bg-[#2b2d31] p-3 space-y-1" style={{ borderColor: ticketColor || "#10b981" }}>
                              <p className="text-sm font-bold text-white">🎫 Support Ticket Created</p>
                              <p className="text-xs text-[#dbdee1]">
                                {ticketWelcomeMessage
                                  ? ticketWelcomeMessage.replace(/{user}/g, "@YourUsername").replace(/{username}/g, "YourUsername")
                                  : "Welcome, @YourUsername! Please describe your issue or inquiry, and a staff member will assist you shortly."}
                              </p>
                            </div>
                            <div className="mt-2">
                              <button disabled className="px-3 py-1.5 bg-red-600 text-white text-xs font-semibold rounded opacity-90 cursor-not-allowed flex items-center gap-1.5">
                                🔒 {ticketCloseBtnLabel || "Close Ticket"}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: MUSIC & PLAYLISTS */}
            {activeTab === "music" && (
              <div className="space-y-6">
                {musicError && (
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                    ⚠️ {musicError}
                  </div>
                )}
                {musicSuccess && (
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                    ✓ {musicSuccess}
                  </div>
                )}

                <div className="grid gap-6 lg:grid-cols-12">
                  {/* Left: Create Playlist & Deploy Panel */}
                  <div className="lg:col-span-5 space-y-6">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const ok = await handleMusicAction({
                          action: "create_playlist",
                          name: newPlaylistName,
                          description: newPlaylistDesc,
                        });
                        if (ok) {
                          setSelectedPlaylistName(newPlaylistName.trim());
                          setNewPlaylistName("");
                          setNewPlaylistDesc("");
                        }
                      }}
                      className="p-5 rounded-2xl border border-white/10 bg-black/40 space-y-4"
                    >
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Music className="h-4 w-4 text-violet-400" />
                        <span>Create Server Playlist (Admin)</span>
                      </h3>
                      <div className="space-y-2">
                        <input
                          type="text"
                          required
                          placeholder="Playlist Name (e.g. Chill Vibes)"
                          value={newPlaylistName}
                          onChange={(e) => setNewPlaylistName(e.target.value)}
                          className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
                        />
                        <input
                          type="text"
                          placeholder="Description (optional)"
                          value={newPlaylistDesc}
                          onChange={(e) => setNewPlaylistDesc(e.target.value)}
                          className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isMusicLoading}
                        className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2"
                      >
                        <Plus className="h-4 w-4" /> Create Playlist
                      </button>
                    </form>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await handleMusicAction({
                          action: "deploy_panel",
                          channelId: musicDeployChannelId,
                          title: musicDeployTitle,
                        });
                      }}
                      className="p-5 rounded-2xl border border-white/10 bg-black/40 space-y-4"
                    >
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Volume2 className="h-4 w-4 text-emerald-400" />
                        <span>Deploy Music Guide to Discord</span>
                      </h3>
                      <p className="text-xs text-zinc-400">
                        Post an embed in any channel listing your server playlists and music commands so everyone can listen.
                      </p>
                      <div className="space-y-2">
                        <select
                          value={musicDeployChannelId}
                          onChange={(e) => setMusicDeployChannelId(e.target.value)}
                          className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                        >
                          <option value="">Select a channel...</option>
                          {guildChannels.map((c) => (
                            <option key={c.id} value={c.id}>
                              #{c.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={musicDeployTitle}
                          onChange={(e) => setMusicDeployTitle(e.target.value)}
                          placeholder="Panel Title"
                          className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isMusicLoading || !musicDeployChannelId}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-all"
                      >
                        Deploy Music Panel
                      </button>
                    </form>
                  </div>

                  {/* Right: Manage Playlists & Songs */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="p-5 rounded-2xl border border-white/10 bg-black/40 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-white">
                          Server Playlists ({musicPlaylists.length})
                        </h3>
                        <span className="text-[11px] text-zinc-400">
                          Anyone in Discord can play with <code className="text-violet-400">/playlist play &lt;name&gt;</code>
                        </span>
                      </div>

                      {musicPlaylists.length === 0 ? (
                        <div className="p-8 text-center border border-dashed border-white/10 rounded-xl">
                          <Music className="h-8 w-8 text-zinc-600 mx-auto mb-2" />
                          <p className="text-sm text-zinc-400">No playlists yet. Create your first playlist on the left!</p>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap gap-2">
                            {musicPlaylists.map((pl) => {
                              const active = selectedPlaylistName === pl.name;
                              return (
                                <button
                                  key={pl.name}
                                  type="button"
                                  onClick={() => setSelectedPlaylistName(pl.name)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                                    active
                                      ? "bg-violet-600/25 border-violet-500/50 text-white"
                                      : "bg-white/5 border-white/10 text-zinc-400 hover:text-white"
                                  }`}
                                >
                                  💿 {pl.name} ({pl.tracks?.length || 0})
                                </button>
                              );
                            })}
                          </div>

                          {(() => {
                            const activePl =
                              musicPlaylists.find((p) => p.name === selectedPlaylistName) || musicPlaylists[0];
                            if (!activePl) return null;
                            return (
                              <div className="space-y-4 pt-3 border-t border-white/10">
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <h4 className="text-base font-bold text-white">{activePl.name}</h4>
                                    <p className="text-[11px] text-zinc-400">
                                      {activePl.tracks?.length || 0} / 1000 songs
                                      {activePl.description ? ` · ${activePl.description}` : ""}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (confirm(`Delete playlist "${activePl.name}"?`)) {
                                        handleMusicAction({ action: "delete_playlist", playlistName: activePl.name });
                                      }
                                    }}
                                    className="px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-xs font-semibold flex items-center gap-1"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Delete
                                  </button>
                                </div>

                                <form
                                  onSubmit={async (e) => {
                                    e.preventDefault();
                                    const ok = await handleMusicAction({
                                      action: "add_track",
                                      playlistName: activePl.name,
                                      query: newTrackQuery,
                                    });
                                    if (ok) setNewTrackQuery("");
                                  }}
                                  className="flex flex-col sm:flex-row gap-2"
                                >
                                  <input
                                    type="text"
                                    required
                                    placeholder="Search song name or paste YouTube/audio link..."
                                    value={newTrackQuery}
                                    onChange={(e) => setNewTrackQuery(e.target.value)}
                                    className="flex-1 bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
                                  />
                                  <button
                                    type="submit"
                                    disabled={isMusicLoading || (activePl.tracks?.length || 0) >= 1000}
                                    className="px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg shrink-0"
                                  >
                                    {isMusicLoading ? "Adding..." : "+ Add Song"}
                                  </button>
                                </form>

                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-violet-500/5 border border-violet-500/20">
                                  <div className="space-y-0.5">
                                    <p className="text-xs font-semibold text-violet-300">
                                      Bulk Import from .txt or .docx
                                    </p>
                                    <p className="text-[10px] text-zinc-400">
                                      One song name per line (in order). Supports up to 1,000 songs per playlist.
                                    </p>
                                  </div>
                                  <label className={`shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold text-center transition-colors ${
                                    isMusicLoading || (activePl.tracks?.length || 0) >= 1000
                                      ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                                      : "bg-violet-600/25 hover:bg-violet-600/40 border border-violet-500/40 text-violet-200 cursor-pointer"
                                  }`}>
                                    📄 Upload .txt / .docx
                                    <input
                                      type="file"
                                      accept=".txt,.docx"
                                      disabled={isMusicLoading || (activePl.tracks?.length || 0) >= 1000}
                                      onChange={(e) => handleBulkFileImport(e, activePl.name, activePl.tracks?.length || 0)}
                                      className="hidden"
                                    />
                                  </label>
                                </div>

                                {bulkImportProgress && (
                                  <div className="p-3 rounded-xl bg-black/50 border border-white/10 space-y-1.5">
                                    <div className="flex items-center justify-between text-[11px] text-zinc-300 font-semibold">
                                      <span>
                                        Importing songs in order: {bulkImportProgress.current} / {bulkImportProgress.total}
                                      </span>
                                      <span className="text-emerald-400">
                                        {bulkImportProgress.added} added
                                        {bulkImportProgress.failed > 0 ? ` · ${bulkImportProgress.failed} skipped` : ""}
                                      </span>
                                    </div>
                                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-violet-500 transition-all duration-300"
                                        style={{
                                          width: `${Math.round((bulkImportProgress.current / Math.max(1, bulkImportProgress.total)) * 100)}%`,
                                        }}
                                      />
                                    </div>
                                  </div>
                                )}

                                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                                  {!activePl.tracks || activePl.tracks.length === 0 ? (
                                    <p className="text-xs text-zinc-500 italic py-4 text-center">
                                      No songs in this playlist yet.
                                    </p>
                                  ) : (
                                    activePl.tracks.map((track: any, idx: number) => (
                                      <div
                                        key={`${track.url}-${idx}`}
                                        className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/5"
                                      >
                                        <div className="flex items-center gap-3 min-w-0">
                                          <span className="text-xs font-mono text-zinc-500 w-5 text-center shrink-0">
                                            {idx + 1}
                                          </span>
                                          {track.thumbnail && (
                                            <img
                                              src={track.thumbnail}
                                              alt={track.title}
                                              className="h-9 w-9 rounded-lg object-cover shrink-0"
                                            />
                                          )}
                                          <div className="min-w-0">
                                            <p className="text-xs sm:text-sm font-semibold text-white truncate">
                                              {track.title}
                                            </p>
                                            <p className="text-[10px] text-zinc-500">
                                              {track.duration || "Audio"}
                                            </p>
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleMusicAction({
                                              action: "remove_track",
                                              playlistName: activePl.name,
                                              trackIndex: idx,
                                            })
                                          }
                                          className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg shrink-0"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    ))
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: YOUTUBE SYNC INTEGRATIONS */}
            {activeTab === "youtube" && (
              <div className="space-y-8">
                {/* Error/Success banners */}
                {submitError && (
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                    ⚠️ {submitError}
                  </div>
                )}
                {submitSuccess && (
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                    ✓ {submitSuccess}
                  </div>
                )}

                <div className="grid gap-8 lg:grid-cols-12">
                  {/* Form config panel */}
                  <div className="lg:col-span-7 space-y-5">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Plus className="h-4 w-4 text-red-500" />
                      <span>Link New YouTube Channel</span>
                    </h3>

                    <form onSubmit={handleAddFeed} className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">YouTube URL / Handle</label>
                          <input
                            type="text"
                            placeholder="youtube.com/@handle"
                            value={urlInput}
                            onChange={(e) => setUrlInput(e.target.value)}
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-red-500/50"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Target Discord Channel</label>
                          <select
                            value={channelInput}
                            onChange={(e) => setChannelInput(e.target.value)}
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500/50"
                          >
                            <option value="">Select a channel...</option>
                            {guildChannels.map((c) => (
                              <option key={c.id} value={c.id}>
                                #{c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Friendly Name (Optional)</label>
                          <input
                            type="text"
                            placeholder="e.g. Ghost Corporation"
                            value={friendlyNameInput}
                            onChange={(e) => setFriendlyNameInput(e.target.value)}
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-red-500/50"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Role Ping Tag</label>
                          <input
                            type="text"
                            placeholder="e.g. @everyone or role ID"
                            value={pingRoleInput}
                            onChange={(e) => setPingRoleInput(e.target.value)}
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-red-500/50"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase">Custom Embed Title Format</label>
                        <input
                          type="text"
                          value={customTitleInput}
                          onChange={(e) => setCustomTitleInput(e.target.value)}
                          className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500/50"
                        />
                        <span className="text-[10px] text-zinc-500">Supports `{`{video_title}`}` and `{`{channel_name}`}`.</span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase">Custom Message/Alert Body</label>
                        <input
                          type="text"
                          value={customMsgInput}
                          onChange={(e) => setCustomMsgInput(e.target.value)}
                          className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500/50"
                        />
                        <span className="text-[10px] text-zinc-500">Supports `{`{channel_name}`}`.</span>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50 transition-all"
                      >
                        {isSubmitting ? "Linking Feed..." : "Link YouTube Feed"}
                      </button>
                    </form>
                  </div>

                  {/* Visual Discord Embed Mock Preview */}
                  <div className="lg:col-span-5 space-y-4">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase flex items-center gap-1.5">
                      <Volume2 className="h-3.5 w-3.5 text-red-500" />
                      <span>Live Discord Embed Preview</span>
                    </h3>

                    {/* Discord message container mock */}
                    <div className="p-4 rounded-xl bg-[#2b2d31] border border-black/20 text-sm font-sans space-y-2 select-none shadow-lg">
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-full bg-[#ef4444]/15 flex items-center justify-center text-red-500 font-bold border border-red-500/20 shrink-0">
                          G
                        </div>
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-white text-xs hover:underline cursor-pointer">GHOST CORPORATION</span>
                            <span className="bg-[#5865f2] text-[9px] text-white px-1.5 py-0.5 rounded font-medium scale-90">BOT</span>
                            <span className="text-[10px] text-zinc-400">Today at 8:30 PM</span>
                          </div>
                          
                          <p className="text-zinc-200 text-xs font-medium">
                            {pingRoleInput && <span className="text-[#e0c4ff] hover:underline cursor-pointer mr-1">{pingRoleInput}</span>}
                            {customMsgInput
                              .replace(/{channel_name}/g, friendlyNameInput || "Ghost Corporation")
                              .replace(/\*\*(.*?)\*\*/g, "$1")}
                          </p>

                          <div className="border-l-4 border-[#ef4444] bg-[#1e1f22] rounded px-4 py-3 max-w-[430px] space-y-2">
                            <span className="text-[10px] font-bold text-zinc-400 tracking-wider">YouTube Uplink</span>
                            <h4 className="text-sm font-semibold text-[#00a8fc] hover:underline cursor-pointer">
                              {customTitleInput
                                .replace(/{video_title}/g, "BUILDING GHOST BOT ECOSYSTEM!")
                                .replace(/{channel_name}/g, friendlyNameInput || "Ghost Corporation")}
                            </h4>
                            <p className="text-xs text-zinc-300 leading-normal">
                              Check out the latest upload from {friendlyNameInput || "Ghost Corporation"}! Like and subscribe!
                            </p>
                            <div className="relative aspect-video rounded overflow-hidden border border-black/40">
                              <img
                                src="https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
                                alt="Video Thumbnail"
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/10 hover:bg-black/0 transition-colors" />
                            </div>
                          </div>

                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Linked Feeds Table */}
                <div className="border-t border-white/5 pt-8">
                  <h3 className="text-base font-bold text-white mb-4">Linked Feeds ({feeds.length})</h3>

                  {isLoadingFeeds ? (
                    <div className="text-xs text-zinc-500 py-4 flex items-center gap-2">
                      <RefreshCw className="h-3 w-3 animate-spin text-red-500" />
                      <span>Fetching active feeds from database...</span>
                    </div>
                  ) : feeds.length === 0 ? (
                    <p className="text-xs text-zinc-500">No YouTube channels linked to this server yet.</p>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {feeds.map((feed) => (
                        <div key={feed.youtubeChannelId} className="p-4 rounded-xl border border-white/5 bg-[#0a0a0f] flex items-center justify-between gap-4">
                          <div className="min-w-0 space-y-1">
                            <p className="text-xs font-bold text-white truncate">{feed.youtubeChannelName}</p>
                            <p className="text-[10px] text-zinc-500 font-mono truncate">ID: {feed.youtubeChannelId}</p>
                            <p className="text-[10px] text-red-400">Target Channel: {getChannelName(feed.discordChannelId)}</p>
                          </div>
                          <button
                            onClick={() => handleDeleteFeed(feed.youtubeChannelId)}
                            className="p-2 rounded-lg bg-red-600/10 border border-red-500/20 text-red-400 hover:bg-red-600 hover:text-white transition-all shrink-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: RULES VERIFICATION GATE */}
            {activeTab === "verification" && (
              <div className="space-y-8">
                {/* Error/Success banners */}
                {verifyError && (
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                    ⚠️ {verifyError}
                  </div>
                )}
                {verifySuccess && (
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                    ✓ {verifySuccess}
                  </div>
                )}

                <div className="grid gap-8 lg:grid-cols-12">
                  {/* Configuration Form */}
                  <div className="lg:col-span-7 space-y-5">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Lock className="h-4 w-4 text-red-500" />
                      <span>Configure Rules Verification Gate</span>
                    </h3>

                    <form onSubmit={handleSaveVerification} className="space-y-4">
                      {/* Active Toggle Switch */}
                      <div className="flex items-center justify-between p-4 rounded-xl border border-white/5 bg-white/5">
                        <div>
                          <span className="text-xs font-bold text-white block">Verification Status</span>
                          <span className="text-[10px] text-zinc-400">Enable or disable the verification gateway requirements for new members.</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setVerifyEnabled(!verifyEnabled)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                            verifyEnabled ? "bg-red-600" : "bg-zinc-800"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              verifyEnabled ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>

                      {/* Inputs Row */}
                      <div className="grid gap-4 sm:grid-cols-3">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Verification Channel</label>
                          <select
                            value={verifyChannelId}
                            onChange={(e) => setVerifyChannelId(e.target.value)}
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500/50 animate-fade-in"
                          >
                            <option value="">Select a channel...</option>
                            {guildChannels.map((c) => (
                              <option key={c.id} value={c.id}>
                                #{c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Unverified Role</label>
                          <select
                            value={verifyUnverifiedRoleId}
                            onChange={(e) => setVerifyUnverifiedRoleId(e.target.value)}
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500/50 animate-fade-in"
                          >
                            <option value="">Select a role (optional)...</option>
                            {guildRoles.map((r) => (
                              <option key={r.id} value={r.id}>
                                @{r.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Verified Role</label>
                          <select
                            value={verifyRoleId}
                            onChange={(e) => setVerifyRoleId(e.target.value)}
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500/50 animate-fade-in"
                          >
                            <option value="">Select a role...</option>
                            {guildRoles.map((r) => (
                              <option key={r.id} value={r.id}>
                                @{r.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Title & Button Label */}
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Embed Title</label>
                          <input
                            type="text"
                            value={verifyTitle}
                            onChange={(e) => setVerifyTitle(e.target.value)}
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500/50"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Button Label</label>
                          <input
                            type="text"
                            value={verifyButtonLabel}
                            onChange={(e) => setVerifyButtonLabel(e.target.value)}
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500/50"
                          />
                        </div>
                      </div>

                      {/* Description */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase">Embed Description</label>
                        <textarea
                          rows={3}
                          value={verifyDescription}
                          onChange={(e) => setVerifyDescription(e.target.value)}
                          className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500/50 resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isVerifyingSubmit}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50 transition-all"
                      >
                        {isVerifyingSubmit ? "Saving Gateway Config..." : "Save Verification Config"}
                      </button>
                    </form>

                    <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] leading-relaxed">
                      💡 **Server Integration Tip**: After saving, the verification card is automatically posted to the channel! Ensure the **GHOST CORPORATION** role is positioned *higher* than the configured verified role in your server&apos;s role settings, otherwise the bot won&apos;t have permission to assign it!
                    </div>
                  </div>

                  {/* Discord Verification Embed Preview */}
                  <div className="lg:col-span-5 space-y-4">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase flex items-center gap-1.5">
                      <Volume2 className="h-3.5 w-3.5 text-red-500" />
                      <span>Live Discord Gateway Preview</span>
                    </h3>

                    {/* Discord message container mock */}
                    <div className="p-4 rounded-xl bg-[#2b2d31] border border-black/20 text-sm font-sans space-y-2 select-none shadow-lg">
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-full bg-[#ef4444]/15 flex items-center justify-center text-red-500 font-bold border border-red-500/20 shrink-0">
                          G
                        </div>
                        <div className="space-y-2.5 min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-white text-xs hover:underline cursor-pointer">GHOST CORPORATION</span>
                            <span className="bg-[#5865f2] text-[9px] text-white px-1.5 py-0.5 rounded font-medium scale-90">BOT</span>
                            <span className="text-[10px] text-zinc-400">Today at 8:35 PM</span>
                          </div>

                          {/* Embed Card */}
                          <div className="border-l-4 border-[#3b82f6] bg-[#1e1f22] rounded px-4 py-3 max-w-[430px] space-y-2">
                            <h4 className="text-sm font-bold text-white leading-normal">
                              {verifyTitle || "Server Verification Required"}
                            </h4>
                            <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line">
                              {verifyDescription || "Click the button below to verify your account and gain access to the server."}
                            </p>
                          </div>

                          {/* Verify Button */}
                          <div className="flex">
                            <button
                              type="button"
                              className="px-4 py-2 bg-[#248046] hover:bg-[#1a6535] text-white text-xs font-semibold rounded transition-colors flex items-center gap-1.5 shadow"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>{verifyButtonLabel || "Verify"}</span>
                            </button>
                          </div>

                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: WELCOME CONFIG */}
            {activeTab === "welcome" && (
              <div className="space-y-8 animate-fade-in">
                {welcomeError && (
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                    ⚠️ {welcomeError}
                  </div>
                )}
                {welcomeSuccess && (
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                    ✓ {welcomeSuccess}
                  </div>
                )}

                <div className="grid gap-8 lg:grid-cols-12">
                  {/* Configuration Form */}
                  <div className="lg:col-span-7 space-y-5">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-purple-500" />
                      <span>Configure Welcome Message</span>
                    </h3>

                    <form onSubmit={handleSaveWelcome} className="space-y-4">
                      {/* Active Toggle Switch */}
                      <div className="flex items-center justify-between p-4 rounded-xl border border-white/5 bg-white/5">
                        <div>
                          <span className="text-xs font-bold text-white block">Welcome Message Status</span>
                          <span className="text-[10px] text-zinc-400">Enable or disable sending a welcome embed to new members.</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setWelcomeEnabled(!welcomeEnabled)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                            welcomeEnabled ? "bg-purple-600" : "bg-zinc-800"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              welcomeEnabled ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Welcome Channel</label>
                          <select
                            value={welcomeChannelId}
                            onChange={(e) => setWelcomeChannelId(e.target.value)}
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500/50"
                          >
                            <option value="">Select a channel...</option>
                            {guildChannels.map((c) => (
                              <option key={c.id} value={c.id}>
                                #{c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Global Embed Color</label>
                          <div className="flex gap-2 items-center">
                            <input
                              type="color"
                              value={globalEmbedColor}
                              onChange={(e) => setGlobalEmbedColor(e.target.value)}
                              className="h-8 w-12 rounded cursor-pointer bg-transparent border-0 p-0"
                            />
                            <input
                              type="text"
                              value={globalEmbedColor}
                              onChange={(e) => setGlobalEmbedColor(e.target.value)}
                              className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono uppercase focus:outline-none focus:border-purple-500/50"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase">Embed Title</label>
                        <input
                          type="text"
                          value={welcomeTitle}
                          onChange={(e) => setWelcomeTitle(e.target.value)}
                          placeholder="Welcome to {server}!"
                          className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500/50"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase">Embed Description</label>
                        <textarea
                          rows={3}
                          value={welcomeDescription}
                          onChange={(e) => setWelcomeDescription(e.target.value)}
                          placeholder="Welcome {user}! We are glad to have you here."
                          className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500/50 resize-none"
                        />
                        <div className="text-[10px] text-zinc-500">
                          Available variables: <code className="text-purple-400">{"{user}"}</code>, <code className="text-purple-400">{"{server}"}</code>, <code className="text-purple-400">{"{count}"}</code>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Image URL (Optional)</label>
                          <input
                            type="text"
                            value={welcomeImageUrl}
                            onChange={(e) => setWelcomeImageUrl(e.target.value)}
                            placeholder="https://example.com/image.png"
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500/50"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Thumbnail URL (Optional)</label>
                          <input
                            type="text"
                            value={welcomeThumbnailUrl}
                            onChange={(e) => setWelcomeThumbnailUrl(e.target.value)}
                            placeholder="https://example.com/icon.png"
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500/50"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-3 py-2">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" className="sr-only peer" checked={welcomeWithMemberCount} onChange={(e) => setWelcomeWithMemberCount(e.target.checked)} />
                          <div className="w-9 h-5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-500"></div>
                        </label>
                        <span className="text-xs font-bold text-zinc-300">Include Server Member Count in Footer</span>
                      </div>

                      <button
                        type="submit"
                        disabled={isWelcomeSubmit}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 px-5 py-3 text-xs font-bold text-white hover:bg-purple-700 disabled:opacity-50 transition-all shadow-lg shadow-purple-600/20"
                      >
                        {isWelcomeSubmit ? "Saving Configuration..." : "Save Welcome Configuration"}
                      </button>
                    </form>
                  </div>

                  {/* Discord Welcome Embed Preview */}
                  <div className="lg:col-span-5 space-y-4">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase flex items-center gap-1.5">
                      <Volume2 className="h-3.5 w-3.5 text-purple-500" />
                      <span>Live Discord Preview</span>
                    </h3>

                    {/* Discord message container mock */}
                    <div className="p-4 rounded-xl bg-[#2b2d31] border border-black/20 text-sm font-sans space-y-2 select-none shadow-lg">
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-full bg-[#ef4444]/15 flex items-center justify-center text-red-500 font-bold border border-red-500/20 shrink-0">
                          G
                        </div>
                        <div className="space-y-2.5 min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-white text-xs hover:underline cursor-pointer">GHOST CORPORATION</span>
                            <span className="bg-[#5865f2] text-[9px] text-white px-1.5 py-0.5 rounded font-medium scale-90">BOT</span>
                            <span className="text-[10px] text-zinc-400">Today at 9:00 PM</span>
                          </div>
                          
                          <p className="text-zinc-300 text-xs font-medium">
                            Welcome to the server, <span className="text-[#c9cdfb] bg-[#5865f2]/20 hover:bg-[#5865f2]/40 cursor-pointer rounded px-0.5">@NewMember</span>!
                          </p>

                          {/* Embed Card */}
                          <div className="border-l-4 bg-[#1e1f22] rounded max-w-[430px] flex" style={{ borderLeftColor: globalEmbedColor }}>
                            <div className="p-4 w-full space-y-3">
                              <div className="flex justify-between gap-4">
                                <div className="space-y-2 flex-1">
                                  <h4 className="text-sm font-bold text-white leading-normal">
                                    {welcomeTitle.replace(/{server}/g, "Ghost Network").replace(/{user}/g, "@NewMember").replace(/{count}/g, "1,337") || "Welcome!"}
                                  </h4>
                                  <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line">
                                    {welcomeDescription.replace(/{server}/g, "Ghost Network").replace(/{user}/g, "<@123456>").replace(/{count}/g, "1,337") || "Welcome to the server!"}
                                  </p>
                                </div>
                                {welcomeThumbnailUrl && (
                                  <img src={welcomeThumbnailUrl} alt="Thumbnail" className="w-16 h-16 rounded-lg object-cover bg-black/20 shrink-0" onError={(e) => e.currentTarget.style.display = 'none'} />
                                )}
                              </div>
                              {welcomeImageUrl && (
                                <img src={welcomeImageUrl} alt="Main" className="w-full rounded-lg object-cover bg-black/20 max-h-[250px]" onError={(e) => e.currentTarget.style.display = 'none'} />
                              )}
                              {welcomeWithMemberCount && (
                                <div className="flex items-center gap-2 pt-2">
                                  <div className="w-5 h-5 rounded-full bg-[#313338] flex items-center justify-center border border-white/5">
                                    <Users className="w-3 h-3 text-zinc-400" />
                                  </div>
                                  <span className="text-[10px] font-medium text-zinc-400">You are the 1,337th member</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: GOODBYE */}
            {activeTab === "goodbye" && (
              <div className="space-y-8 animate-fade-in">
                {goodbyeError && (
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                    ⚠️ {goodbyeError}
                  </div>
                )}
                {goodbyeSuccess && (
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                    ✓ {goodbyeSuccess}
                  </div>
                )}

                <div className="grid gap-8 lg:grid-cols-12">
                  {/* Configuration Form */}
                  <div className="lg:col-span-7 space-y-5">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-purple-500" />
                      <span>Configure Goodbye Message</span>
                    </h3>

                    <form onSubmit={handleSaveGoodbye} className="space-y-4">
                      {/* Active Toggle Switch */}
                      <div className="flex items-center justify-between p-4 rounded-xl border border-white/5 bg-white/5">
                        <div>
                          <span className="text-xs font-bold text-white block">Goodbye Message Status</span>
                          <span className="text-[10px] text-zinc-400">Enable or disable sending a goodbye embed to members who leave.</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setGoodbyeEnabled(!goodbyeEnabled)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                            goodbyeEnabled ? "bg-purple-600" : "bg-zinc-800"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              goodbyeEnabled ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Goodbye Channel</label>
                          <select
                            value={goodbyeChannelId}
                            onChange={(e) => setGoodbyeChannelId(e.target.value)}
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500/50"
                          >
                            <option value="">Select a channel...</option>
                            {guildChannels.map((c) => (
                              <option key={c.id} value={c.id}>
                                #{c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Global Embed Color</label>
                          <div className="flex gap-2 items-center">
                            <input
                              type="color"
                              value={globalEmbedColor}
                              onChange={(e) => setGlobalEmbedColor(e.target.value)}
                              className="h-8 w-12 rounded cursor-pointer bg-transparent border-0 p-0"
                            />
                            <input
                              type="text"
                              value={globalEmbedColor}
                              onChange={(e) => setGlobalEmbedColor(e.target.value)}
                              className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono uppercase focus:outline-none focus:border-purple-500/50"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase">Embed Title</label>
                        <input
                          type="text"
                          value={goodbyeTitle}
                          onChange={(e) => setGoodbyeTitle(e.target.value)}
                          placeholder="Goodbye from {server}!"
                          className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500/50"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase">Embed Description</label>
                        <textarea
                          rows={3}
                          value={goodbyeDescription}
                          onChange={(e) => setGoodbyeDescription(e.target.value)}
                          placeholder="Goodbye {user}! We are sad to see you go."
                          className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500/50 resize-none"
                        />
                        <div className="text-[10px] text-zinc-500">
                          Available variables: <code className="text-purple-400">{"{user}"}</code>, <code className="text-purple-400">{"{server}"}</code>, <code className="text-purple-400">{"{count}"}</code>, <code className="text-purple-400">{"{inviter}"}</code>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Image URL (Optional)</label>
                          <input
                            type="text"
                            value={goodbyeImageUrl}
                            onChange={(e) => setGoodbyeImageUrl(e.target.value)}
                            placeholder="https://example.com/image.png"
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500/50"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase">Thumbnail URL (Optional)</label>
                          <input
                            type="text"
                            value={goodbyeThumbnailUrl}
                            onChange={(e) => setGoodbyeThumbnailUrl(e.target.value)}
                            placeholder="https://example.com/icon.png"
                            className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500/50"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-3 py-2">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" className="sr-only peer" checked={goodbyeWithMemberCount} onChange={(e) => setGoodbyeWithMemberCount(e.target.checked)} />
                          <div className="w-9 h-5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-500"></div>
                        </label>
                        <span className="text-xs font-bold text-zinc-300">Include Server Member Count in Footer</span>
                      </div>

                      <button
                        type="submit"
                        disabled={isGoodbyeSubmit}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 px-5 py-3 text-xs font-bold text-white hover:bg-purple-700 disabled:opacity-50 transition-all shadow-lg shadow-purple-600/20"
                      >
                        {isGoodbyeSubmit ? "Saving Configuration..." : "Save Goodbye Configuration"}
                      </button>
                    </form>
                  </div>

                  {/* Discord Goodbye Embed Preview */}
                  <div className="lg:col-span-5 space-y-4">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase flex items-center gap-1.5">
                      <Volume2 className="h-3.5 w-3.5 text-purple-500" />
                      <span>Live Discord Preview</span>
                    </h3>

                    {/* Discord message container mock */}
                    <div className="p-4 rounded-xl bg-[#2b2d31] border border-black/20 text-sm font-sans space-y-2 select-none shadow-lg">
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-full bg-[#ef4444]/15 flex items-center justify-center text-red-500 font-bold border border-red-500/20 shrink-0">
                          G
                        </div>
                        <div className="space-y-2.5 min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-white text-xs hover:underline cursor-pointer">GHOST CORPORATION</span>
                            <span className="bg-[#5865f2] text-[9px] text-white px-1.5 py-0.5 rounded font-medium scale-90">BOT</span>
                            <span className="text-[10px] text-zinc-400">Today at 9:00 PM</span>
                          </div>
                          
                          <p className="text-zinc-300 text-xs font-medium">
                            Goodbye, <span className="text-[#c9cdfb] bg-[#5865f2]/20 hover:bg-[#5865f2]/40 cursor-pointer rounded px-0.5">@OldMember</span>!
                          </p>

                          {/* Embed Card */}
                          <div className="border-l-4 bg-[#1e1f22] rounded max-w-[430px] flex" style={{ borderLeftColor: globalEmbedColor }}>
                            <div className="p-4 w-full space-y-3">
                              <div className="flex justify-between gap-4">
                                <div className="space-y-2 flex-1">
                                  <h4 className="text-sm font-bold text-white leading-normal">
                                    {goodbyeTitle.replace(/{server}/g, "Ghost Network").replace(/{user}/g, "@OldMember").replace(/{count}/g, "1,336") || "Goodbye!"}
                                  </h4>
                                  <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line">
                                    {goodbyeDescription.replace(/{server}/g, "Ghost Network").replace(/{user}/g, "<@123456>").replace(/{count}/g, "1,336") || "Goodbye!"}
                                  </p>
                                </div>
                                {goodbyeThumbnailUrl && (
                                  <img src={goodbyeThumbnailUrl} alt="Thumbnail" className="w-16 h-16 rounded-lg object-cover bg-black/20 shrink-0" onError={(e) => e.currentTarget.style.display = 'none'} />
                                )}
                              </div>
                              {goodbyeImageUrl && (
                                <img src={goodbyeImageUrl} alt="Main" className="w-full rounded-lg object-cover bg-black/20 max-h-[250px]" onError={(e) => e.currentTarget.style.display = 'none'} />
                              )}
                              {goodbyeWithMemberCount && (
                                <div className="flex items-center gap-2 pt-2">
                                  <div className="w-5 h-5 rounded-full bg-[#313338] flex items-center justify-center border border-white/5">
                                    <Users className="w-3 h-3 text-zinc-400" />
                                  </div>
                                  <span className="text-[10px] font-medium text-zinc-400">We now have 1,336 members</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}



            {/* TAB CONTENT: WHITELISTS */}

            {activeTab === "whitelists" && (
              <div className="space-y-8 animate-fade-in">
                {/* Error/Success banners */}
                {whitelistError && (
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                    ⚠️ {whitelistError}
                  </div>
                )}
                {whitelistSuccess && (
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                    ✓ {whitelistSuccess}
                  </div>
                )}

                {/* ── Command Access Whitelist (FEATURED) ─────────────────────── */}
                <div className="p-5 rounded-xl border border-amber-500/25 bg-amber-500/5 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Terminal className="h-4 w-4 text-amber-400" />
                        <span>Command Access Whitelist</span>
                        <span className="px-2 py-0.5 rounded text-[9px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase tracking-wider">Active Control</span>
                      </h3>
                      <p className="text-[10px] text-zinc-400">
                        Only users listed here can execute <strong className="text-white">any</strong> slash command with the bot.
                        When this list is <strong className="text-amber-400">empty</strong>, all server members can use commands.
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="text-2xl font-black text-amber-400">{commandWhitelist.length}</span>
                      <p className="text-[9px] text-zinc-500 uppercase tracking-widest">Authorized</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Paste Discord User ID..."
                      value={commandInput}
                      onChange={(e) => setCommandInput(e.target.value)}
                      className="flex-1 bg-black/40 border border-amber-500/20 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
                    />
                    <button
                      type="button"
                      onClick={() => handleModifyWhitelist("add", "command", commandInput)}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-amber-600/20"
                    >
                      Authorize
                    </button>
                  </div>

                  <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                    {commandWhitelist.length === 0 ? (
                      <p className="text-[10px] text-zinc-500 italic py-2">
                        ⚠️ List is empty — all server members can currently use bot commands.
                      </p>
                    ) : (
                      commandWhitelist.map((user) => (
                        <div key={user.id} className="flex items-center justify-between p-2.5 rounded-lg bg-amber-500/5 border border-amber-500/15 gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <img src={user.avatar} alt="Avatar" className="h-7 w-7 rounded-full border border-amber-500/30 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">{user.username}</p>
                              <p className="text-[8px] text-zinc-500 font-mono truncate">{user.id}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleModifyWhitelist("delete", "command", user.id)}
                            className="text-zinc-500 hover:text-red-400 p-1 transition-all shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                {/* ──────────────────────────────────────────────────────────── */}

                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                  
                  {/* General Whitelist */}
                  <div className="p-5 rounded-xl border border-white/5 bg-[#0a0a0f] space-y-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Shield className="h-4 w-4 text-red-500" />
                        <span>Shield General Whitelist</span>
                      </h3>
                      <p className="text-[10px] text-zinc-400">Bypasses standard raid, spam limits, and media blocks.</p>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="User ID..."
                        value={generalInput}
                        onChange={(e) => setGeneralInput(e.target.value)}
                        className="flex-1 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-red-500/50"
                      />
                      <button
                        type="button"
                        onClick={() => handleModifyWhitelist("add", "general", generalInput)}
                        className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all"
                      >
                        Add
                      </button>
                    </div>

                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                      {generalWhitelist.length === 0 ? (
                        <p className="text-[10px] text-zinc-600 italic py-2">No users whitelisted.</p>
                      ) : (
                        generalWhitelist.map((user) => (
                          <div key={user.id} className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/5 gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <img src={user.avatar} alt="Avatar" className="h-6 w-6 rounded-full border border-white/10 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">{user.username}</p>
                                <p className="text-[8px] text-zinc-500 font-mono truncate">{user.id}</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleModifyWhitelist("delete", "general", user.id)}
                              className="text-zinc-500 hover:text-red-400 p-1 transition-all shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Link Whitelist */}
                  <div className="p-5 rounded-xl border border-white/5 bg-[#0a0a0f] space-y-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <UserCheck className="h-4 w-4 text-blue-500" />
                        <span>Link & Invite Whitelist</span>
                      </h3>
                      <p className="text-[10px] text-zinc-400">Allowed to send website links and invite codes.</p>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="User ID..."
                        value={linkInput}
                        onChange={(e) => setLinkInput(e.target.value)}
                        className="flex-1 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500/50"
                      />
                      <button
                        type="button"
                        onClick={() => handleModifyWhitelist("add", "link", linkInput)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all"
                      >
                        Add
                      </button>
                    </div>

                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                      {linkWhitelist.length === 0 ? (
                        <p className="text-[10px] text-zinc-600 italic py-2">No users whitelisted.</p>
                      ) : (
                        linkWhitelist.map((user) => (
                          <div key={user.id} className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/5 gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <img src={user.avatar} alt="Avatar" className="h-6 w-6 rounded-full border border-white/10 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">{user.username}</p>
                                <p className="text-[8px] text-zinc-500 font-mono truncate">{user.id}</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleModifyWhitelist("delete", "link", user.id)}
                              className="text-zinc-500 hover:text-red-400 p-1 transition-all shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Executable Whitelist */}
                  <div className="p-5 rounded-xl border border-white/5 bg-[#0a0a0f] space-y-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Lock className="h-4 w-4 text-emerald-500" />
                        <span>Executable & APK Whitelist</span>
                      </h3>
                      <p className="text-[10px] text-zinc-400">Allowed to upload `.exe` and `.apk` files.</p>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="User ID..."
                        value={exeInput}
                        onChange={(e) => setExeInput(e.target.value)}
                        className="flex-1 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50"
                      />
                      <button
                        type="button"
                        onClick={() => handleModifyWhitelist("add", "exe", exeInput)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all"
                      >
                        Add
                      </button>
                    </div>

                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                      {exeWhitelist.length === 0 ? (
                        <p className="text-[10px] text-zinc-600 italic py-2">No users whitelisted.</p>
                      ) : (
                        exeWhitelist.map((user) => (
                          <div key={user.id} className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/5 gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <img src={user.avatar} alt="Avatar" className="h-6 w-6 rounded-full border border-white/10 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">{user.username}</p>
                                <p className="text-[8px] text-zinc-500 font-mono truncate">{user.id}</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleModifyWhitelist("delete", "exe", user.id)}
                              className="text-zinc-500 hover:text-red-400 p-1 transition-all shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Bot Whitelist */}
                  <div className="p-5 rounded-xl border border-white/5 bg-[#0a0a0f] space-y-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Bot className="h-4 w-4 text-emerald-500" />
                        <span>Bot Whitelist</span>
                      </h3>
                      <p className="text-[10px] text-zinc-400">Bots and webhooks allowed to send messages.</p>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Bot/Webhook ID..."
                        value={botInput}
                        onChange={(e) => setBotInput(e.target.value)}
                        className="flex-1 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50"
                      />
                      <button
                        type="button"
                        onClick={() => handleModifyWhitelist("add", "bot", botInput)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all"
                      >
                        Add
                      </button>
                    </div>

                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                      {botWhitelist.length === 0 ? (
                        <p className="text-[10px] text-zinc-600 italic py-2">No bots whitelisted.</p>
                      ) : (
                        botWhitelist.map((user) => (
                          <div key={user.id} className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/5 gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <img src={user.avatar} alt="Avatar" className="h-6 w-6 rounded-full border border-white/10 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">{user.username}</p>
                                <p className="text-[8px] text-zinc-500 font-mono truncate">{user.id}</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleModifyWhitelist("delete", "bot", user.id)}
                              className="text-zinc-500 hover:text-red-400 p-1 transition-all shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                </div>
              </div>
            )}
          </div>
        </section>
        )}

      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-white/[0.06] bg-[#050508]/70 py-6 mt-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-zinc-300 tracking-wider">GHOST CORP</span>
            <span>&copy; {new Date().getFullYear()}</span>
          </div>
          <span className="text-[11px] text-zinc-600">Enterprise Discord Control Console</span>
        </div>
      </footer>
        </>
      )}
    </div>
  );
}
