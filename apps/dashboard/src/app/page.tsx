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
} from "lucide-react";

// Default guild ID used for preview configuration
const MOCK_GUILD_ID = "1524643033029677116";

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
  const [activeTab, setActiveTab] = useState<"shield" | "mod" | "tickets" | "youtube" | "verification" | "whitelists" | "welcome" | "goodbye" | "music">("shield");
  const [simulatorState, setSimulatorState] = useState<"idle" | "scanning" | "completed">("idle");
  const [simSteps, setSimSteps] = useState<string[]>([]);
  const [threatScore, setThreatScore] = useState<number>(0);

  // Guild Channels & Roles lists fetched from Discord API
  const [guildChannels, setGuildChannels] = useState<{ id: string; name: string }[]>([]);
  const [guildVoiceChannels, setGuildVoiceChannels] = useState<{ id: string; name: string }[]>([]);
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
  const [ticketManagerRoleId, setTicketManagerRoleId] = useState("");
  const [ticketTitle, setTicketTitle] = useState("Support Tickets");
  const [ticketDescription, setTicketDescription] = useState("Click the button below to open a private support ticket.");
  const [ticketCategories, setTicketCategories] = useState<{ id: string; name: string; buttonLabel: string; }[]>([]);
  const [ticketButtonLabel, setTicketButtonLabel] = useState("Create Ticket");
  const [ticketColor, setTicketColor] = useState("#10b981");
  const [ticketImageUrl, setTicketImageUrl] = useState("");
  const [ticketThumbnailUrl, setTicketThumbnailUrl] = useState("");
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

  // Music Config States
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [musicVoiceChannelIds, setMusicVoiceChannelIds] = useState<string[]>([]);
  const [musicError, setMusicError] = useState("");
  const [musicSuccess, setMusicSuccess] = useState("");
  const [isMusicSubmit, setIsMusicSubmit] = useState(false);

  // Playlist Management States
  const [playlists, setPlaylists] = useState<any[]>([]);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [newPlaylistDesc, setNewPlaylistDesc] = useState("");
  const [newPlaylistPublic, setNewPlaylistPublic] = useState(false);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [newTrackTitle, setNewTrackTitle] = useState("");
  const [newTrackUrl, setNewTrackUrl] = useState("");
  const [playlistError, setPlaylistError] = useState("");
  const [playlistSuccess, setPlaylistSuccess] = useState("");

  // Whitelists Tab States
  const [generalWhitelist, setGeneralWhitelist] = useState<{ id: string; username: string; avatar: string }[]>([]);
  const [linkWhitelist, setLinkWhitelist] = useState<{ id: string; username: string; avatar: string }[]>([]);
  const [exeWhitelist, setExeWhitelist] = useState<{ id: string; username: string; avatar: string }[]>([]);
  const [commandWhitelist, setCommandWhitelist] = useState<{ id: string; username: string; avatar: string }[]>([]);
  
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
          // Run API fetches once authenticated
          fetchFeeds();
          fetchVerification();
          fetchTickets();
          fetchWelcome();
          fetchGoodbye();
          fetchGuildInfo();
          fetchWhitelists();
          fetchShield();
          fetchMusic();
          fetchPlaylists();
          fetchAgeGate();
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
    } finally {
      setAuthLoading(false);
    }
  };


  const checkAdminExists = async () => {
    try {
      const checkRes = await fetch("/api/auth/check");
      const checkData = await checkRes.json();
      setAdminExists(checkData.exists);
    } catch (err) {
      console.error("Failed to check if admin exists:", err);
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
          fetchMusic();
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
      const res = await fetch(`/api/shield?guildId=${MOCK_GUILD_ID}`);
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
      const res = await fetch(`/api/account-age-gate?guildId=${MOCK_GUILD_ID}`);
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
          guildId: MOCK_GUILD_ID,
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
          guildId: MOCK_GUILD_ID,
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
      await checkAdminExists();
    } catch (err) {
      alert("Failed to terminate session safely.");
    }
  };

  const fetchMusic = async () => {
    try {
      const res = await fetch(`/api/music?guildId=${MOCK_GUILD_ID}`);
      if (res.ok) {
        const data = await res.json();
        setMusicEnabled(data.config?.enabled || false);
        setMusicVoiceChannelIds(data.config?.voiceChannelIds || []);
      }
    } catch (err) {
      console.error("Failed to fetch music config:", err);
    }
  };

  const handleSaveMusic = async (e: React.FormEvent) => {
    e.preventDefault();
    setMusicError("");
    setMusicSuccess("");
    setIsMusicSubmit(true);

    try {
      const res = await fetch("/api/music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guildId: MOCK_GUILD_ID,
          enabled: musicEnabled,
          voiceChannelIds: musicVoiceChannelIds,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setMusicSuccess("Music configuration deployed successfully!");
        setTimeout(() => setMusicSuccess(""), 3000);
      } else {
        setMusicError(data.error || "Failed to save music configuration.");
      }
    } catch (err) {
      setMusicError("Interface connection timeout.");
    } finally {
      setIsMusicSubmit(false);
    }
  };

  const fetchPlaylists = async () => {
    try {
      const res = await fetch("/api/music/playlists");
      if (res.ok) {
        const data = await res.json();
        setPlaylists(data.playlists || []);
      }
    } catch (err) {
      console.error("Failed to fetch playlists:", err);
    }
  };

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlaylistError("");
    setPlaylistSuccess("");
    if (!newPlaylistName.trim()) {
      setPlaylistError("Playlist name is required");
      return;
    }
    try {
      const res = await fetch("/api/music/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          name: newPlaylistName.trim(),
          description: newPlaylistDesc.trim(),
          isPublic: newPlaylistPublic,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPlaylistSuccess("Playlist created successfully!");
        setPlaylists(data.playlists || []);
        setNewPlaylistName("");
        setNewPlaylistDesc("");
        setNewPlaylistPublic(false);
        setTimeout(() => setPlaylistSuccess(""), 3000);
      } else {
        setPlaylistError(data.error || "Failed to create playlist");
      }
    } catch (err) {
      setPlaylistError("Connection error");
    }
  };

  const handleAddTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlaylistError("");
    setPlaylistSuccess("");
    if (!selectedPlaylistId || !newTrackTitle.trim() || !newTrackUrl.trim()) {
      setPlaylistError("Select a playlist and enter track title & URL");
      return;
    }
    try {
      const res = await fetch("/api/music/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "addTrack",
          playlistId: selectedPlaylistId,
          track: { title: newTrackTitle.trim(), url: newTrackUrl.trim() },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPlaylistSuccess("Track added to playlist!");
        setPlaylists(data.playlists || []);
        setNewTrackTitle("");
        setNewTrackUrl("");
        setTimeout(() => setPlaylistSuccess(""), 3000);
      } else {
        setPlaylistError(data.error || "Failed to add track");
      }
    } catch (err) {
      setPlaylistError("Connection error");
    }
  };

  const handleRemoveTrack = async (playlistId: string, index: number) => {
    try {
      const res = await fetch("/api/music/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "removeTrack", playlistId, index }),
      });
      const data = await res.json();
      if (res.ok) {
        setPlaylists(data.playlists || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    try {
      const res = await fetch("/api/music/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", playlistId }),
      });
      const data = await res.json();
      if (res.ok) {
        setPlaylists(data.playlists || []);
        if (selectedPlaylistId === playlistId) setSelectedPlaylistId(null);
      }
    } catch (err) {
      console.error(err);
    }
  };


  const fetchGuildInfo = async () => {
    setIsLoadingGuildInfo(true);
    try {
      const res = await fetch(`/api/discord/guild-info?guildId=${MOCK_GUILD_ID}`);
      if (res.status === 401) {
        setIsAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setGuildChannels(data.channels || []);
        setGuildVoiceChannels(data.voiceChannels || []);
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
      const res = await fetch(`/api/youtube?guildId=${MOCK_GUILD_ID}`);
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
      const res = await fetch(`/api/verification?guildId=${MOCK_GUILD_ID}`);
      const data = await res.json();
      if (data.config) {
        setVerifyEnabled(data.config.enabled);
        setVerifyChannelId(data.config.channelId || "");
        setVerifyRoleId(data.config.roleId || "");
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
      const res = await fetch(`/api/tickets?guildId=${MOCK_GUILD_ID}`);
      const data = await res.json();
      if (data.panels) {
        setTicketPanels(data.panels);
      }
    } catch (err) {
      console.error("Failed to fetch tickets config:", err);
    }
  };

  const fetchWelcome = async () => {
    try {
      const res = await fetch(`/api/welcome?guildId=${MOCK_GUILD_ID}`);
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
      const res = await fetch(`/api/goodbye?guildId=${MOCK_GUILD_ID}`);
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
      const res = await fetch(`/api/whitelist?guildId=${MOCK_GUILD_ID}`);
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
      }
    } catch (err) {
      console.error("Failed to fetch whitelists:", err);
    } finally {
      setIsLoadingWhitelist(false);
    }
  };

  const handleModifyWhitelist = async (action: "add" | "delete", listType: "general" | "link" | "exe" | "command", userId: string) => {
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
          guildId: MOCK_GUILD_ID,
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
        setWhitelistSuccess(`Successfully ${action === "add" ? "added user to" : "removed user from"} whitelist!`);
        if (listType === "general") setGeneralInput("");
        if (listType === "link") setLinkInput("");
        if (listType === "exe") setExeInput("");
        if (listType === "command") setCommandInput("");
      } else {
        setWhitelistError(data.error || "Failed to update whitelist.");
      }
    } catch (err) {
      setWhitelistError("Network error occurred.");
    }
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
          guildId: MOCK_GUILD_ID,
          action,
          panelId,
          panelChannelId: ticketPanelChannelId,
          ticketTargetChannelId: ticketTargetChannelId,
          managerRoleId: ticketManagerRoleId,
          title: ticketTitle,
          description: ticketDescription,
          categories: ticketCategories,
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
          guildId: MOCK_GUILD_ID,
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
    setTicketManagerRoleId(panel.managerRoleId || "");
    setTicketTitle(panel.title || "Support Tickets");
    setTicketDescription(panel.description || "Click the button below to open a private support ticket.");
    setTicketCategories(panel.categories || []);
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
          guildId: MOCK_GUILD_ID,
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
          guildId: MOCK_GUILD_ID,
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
          guildId: MOCK_GUILD_ID,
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
          guildId: MOCK_GUILD_ID,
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
          guildId: MOCK_GUILD_ID,
          enabled: verifyEnabled,
          channelId: verifyChannelId,
          roleId: verifyRoleId,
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

  // Run Threat Simulator Action
  const startSimulation = () => {
    if (simulatorState === "scanning") return;
    setSimulatorState("scanning");
    setSimSteps([]);
    setThreatScore(0);

    const steps = [
      "Scanning server invitation patterns...",
      "Analyzing user join-rate anomalies (Mass Raid Detection)...",
      "Evaluating account ages and alt-account profiles...",
      "Intercepting malicious phishing links & token grabbers...",
      "Validating webhook permissions & role escalation risks...",
    ];

    steps.forEach((step, idx) => {
      setTimeout(() => {
        setSimSteps((prev) => [...prev, step]);
        if (idx === steps.length - 1) {
          setTimeout(() => {
            setSimulatorState("completed");
            setThreatScore(98);
          }, 800);
        }
      }, (idx + 1) * 900);
    });
  };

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
          <header className="sticky top-0 z-50 border-b border-white/5 bg-[#050508]/80 backdrop-blur-md">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="relative flex h-10 w-10 items-center justify-center rounded-lg bg-red-600/10 border border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
                  <Shield className="h-5 w-5 text-red-500" />
                  <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-red-500 animate-ping" />
                </div>
                <div className="flex flex-col">
                  <span className="text-lg font-black tracking-wider text-white">
                    GHOST <span className="text-red-500">CORP</span>
                  </span>
                  <span className="text-[10px] tracking-widest text-zinc-500 uppercase">
                    Operating System
                  </span>
                </div>
              </div>

              <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-400">
                <a href="#features" className="transition-colors hover:text-white">Features</a>
                <a href="#simulator" className="transition-colors hover:text-white">Security Lab</a>
                <a href="#dashboard" className="transition-colors hover:text-white">Web Portal</a>
                <a href="#pricing" className="transition-colors hover:text-white">Enterprise</a>
              </nav>

              <div className="flex items-center gap-4">
                <span className="hidden sm:inline-block text-xs font-mono text-zinc-500">
                  SECURE NODE: <span className="text-emerald-400">{authUsername}</span>
                </span>
                <button
                  onClick={handleLogout}
                  className="relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 px-4 py-2 text-xs font-bold text-white transition-all duration-300 cursor-pointer"
                >
                  <span>Terminate Session</span>
                </button>
              </div>
            </div>
          </header>

      {/* Main Container */}
      <main className="relative z-10 mx-auto max-w-7xl px-6">
        
        {/* Hero Section */}
        <section className="py-20 md:py-32 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/5 px-4 py-1.5 text-xs font-semibold text-red-400 backdrop-blur-md">
              <Sparkles className="h-3 w-3 animate-pulse" />
              <span>Ghost Shield v2.4 Enterprise Cyber-Defense</span>
            </div>

            <h1 className="mt-8 text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
              Protect. Moderate.
              <span className="block mt-2 bg-gradient-to-r from-red-500 via-rose-500 to-indigo-500 bg-clip-text text-transparent">
                Automate.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base text-zinc-400 sm:text-lg">
              Replaces Carl-bot, Dyno, MEE6, Wick, and Ticket Tool with a singular, militarily secure, 
              AI-driven platform. Zero latency. Infinite scale. Complete command sovereignty.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <a
                href="#dashboard"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3.5 text-sm font-bold text-black transition-all hover:bg-zinc-200"
              >
                <span>Access Console</span>
                <ChevronRight className="h-4 w-4" />
              </a>
              <button
                onClick={startSimulation}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-6 py-3.5 text-sm font-bold text-white transition-all hover:bg-white/10 hover:border-white/20"
              >
                <Activity className="h-4 w-4" />
                <span>Simulate Threat</span>
              </button>
            </div>
          </motion.div>
        </section>

        {/* Real-time Dashboard Controls Section */}
        <section id="dashboard" className="py-20 border-t border-white/5">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <span className="text-xs font-bold tracking-widest text-red-500 uppercase">Interactive Command Center</span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Control Panel & Live Integrations
            </h2>
            <p className="mt-3 text-zinc-400">
              Select a module from the tab bar below to configure features on your server.
            </p>
          </div>

          <div className="glass-card rounded-2xl p-6 border border-zinc-800/80 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
            {/* Custom Tab Switcher */}
            <div className="flex flex-wrap gap-2 border-b border-white/5 pb-4 mb-6">
              {[
                { id: "shield", label: "Ghost Shield", icon: Shield },
                { id: "mod", label: "Moderation", icon: Hammer },
                { id: "tickets", label: "Tickets", icon: Ticket },
                { id: "youtube", label: "YouTube Sync", icon: YoutubeIcon },
                { id: "music", label: "Music 24/7", icon: Music },
                { id: "verification", label: "Verification Gate", icon: UserCheck },
                { id: "welcome", label: "Welcome", icon: Sparkles },
                { id: "goodbye", label: "Goodbye", icon: Sparkles },
                { id: "whitelists", label: "Whitelists", icon: Users },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                      isActive
                        ? "bg-red-600 text-white shadow-md shadow-red-600/20"
                        : "text-zinc-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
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
                      <div className="flex justify-between items-center">
                        <span>Mass-Nuke Protection</span>
                        <div className="flex gap-2 items-center">
                          <select 
                            value={shieldAntiNukePunishment}
                            onChange={(e) => setShieldAntiNukePunishment(e.target.value as any)}
                            className="bg-black border border-zinc-800 rounded px-2 py-1 text-sm outline-none focus:border-zinc-700 text-white"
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

                <div className="pt-2 p-5 rounded-xl border border-amber-500/20 bg-amber-500/5 space-y-4">
                  <div className="flex items-center justify-between">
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
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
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
                      <div className="flex items-center gap-3">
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
              <div className="p-5 rounded-xl border border-white/5 bg-white/5 space-y-3">
                <h3 className="font-bold text-white">Auto-Moderation Regex Rules</h3>
                <p className="text-xs text-zinc-400">Define toxic triggers to instantly ban or mute users.</p>
                <div className="font-mono text-xs text-zinc-400 space-y-2 mt-4 bg-black/40 p-4 rounded-lg">
                  <div className="flex justify-between"><span>/discord\.gg\/[a-zA-Z0-9]+/i</span><span className="text-red-400">DELETE & WARN</span></div>
                  <div className="flex justify-between"><span>/free nitro/i</span><span className="text-red-400">BAN SENDER</span></div>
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
                              setTicketManagerRoleId("");
                              setTicketTitle("Support Tickets");
                              setTicketDescription("Click the button below to open a private support ticket.");
                              setTicketCategories([]);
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
                          <label className="text-xs font-semibold text-zinc-300">Target Ticket Log Channel</label>
                          <select
                            value={ticketTargetChannelId}
                            onChange={(e) => setTicketTargetChannelId(e.target.value)}
                            className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                          >
                            <option value="">Select a channel...</option>
                            {guildChannels.map((c) => (
                              <option key={c.id} value={c.id}>
                                #{c.name}
                              </option>
                            ))}
                          </select>
                          <p className="text-[10px] text-zinc-500">The single channel where all tickets (private threads) will be generated.</p>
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

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Panel Title</label>
                            <input 
                              type="text" 
                              value={ticketTitle}
                              onChange={(e) => setTicketTitle(e.target.value)}
                              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Button Label</label>
                            <input 
                              type="text" 
                              value={ticketButtonLabel}
                              onChange={(e) => setTicketButtonLabel(e.target.value)}
                              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                            />
                          </div>
                        </div>

                        <div className="space-y-3 pt-2">
                          <label className="text-xs font-semibold text-zinc-300">Ticket Categories (Max 5)</label>
                          <div className="space-y-2">
                            {ticketCategories.map((cat, idx) => (
                              <div key={cat.id} className="flex gap-2 items-center bg-black/50 p-2 rounded-lg border border-white/5">
                                <input
                                  type="text"
                                  placeholder="Prefix (e.g. Support)"
                                  value={cat.name}
                                  onChange={(e) => {
                                    const newCats = [...ticketCategories];
                                    newCats[idx].name = e.target.value;
                                    setTicketCategories(newCats);
                                  }}
                                  className="w-1/3 bg-transparent border-none text-sm text-white focus:outline-none placeholder-zinc-600"
                                />
                                <div className="w-px h-6 bg-white/10" />
                                <input
                                  type="text"
                                  placeholder="Button Label (e.g. Create Ticket)"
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
                                  className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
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
                                    { id: Math.random().toString(36).substring(7), name: "New Category", buttonLabel: "Create Ticket" },
                                  ])
                                }
                                className="w-full py-2 border border-dashed border-white/20 rounded-lg text-xs font-bold text-zinc-400 hover:text-white hover:border-white/40 hover:bg-white/5 transition-all flex items-center justify-center gap-2"
                              >
                                <Plus className="h-3 w-3" /> Add Category
                              </button>
                            )}
                          </div>
                          {ticketCategories.length === 0 && (
                            <p className="text-[10px] text-amber-500">
                              No categories defined. A default button will be used.
                            </p>
                          )}
                        </div>

                        <div className="space-y-1.5 pt-2">
                          <label className="text-xs font-semibold text-zinc-300">Panel Description</label>
                          <textarea 
                            rows={3}
                            value={ticketDescription}
                            onChange={(e) => setTicketDescription(e.target.value)}
                            className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-2">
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
                            <label className="text-xs font-semibold text-zinc-300">Thumbnail URL</label>
                            <input 
                              type="text" 
                              placeholder="https://..."
                              value={ticketThumbnailUrl}
                              onChange={(e) => setTicketThumbnailUrl(e.target.value)}
                              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-zinc-300">Large Image URL</label>
                          <input 
                            type="text" 
                            placeholder="https://..."
                            value={ticketImageUrl}
                            onChange={(e) => setTicketImageUrl(e.target.value)}
                            className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-2">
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

                        <div className="grid grid-cols-2 gap-4 pt-2">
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

                        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/5 mt-2">
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Close Ticket Button Label</label>
                            <input 
                              type="text" 
                              placeholder="Close Ticket"
                              value={ticketCloseBtnLabel}
                              onChange={(e) => setTicketCloseBtnLabel(e.target.value)}
                              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                            />
                            <p className="text-[10px] text-zinc-500">Label on the 🔒 button inside the ticket thread.</p>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-zinc-300">Thread Welcome Title</label>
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
                          {ticketThumbnailUrl && (
                            <div className="shrink-0">
                              <img src={ticketThumbnailUrl} alt="Thumbnail" className="w-20 h-20 rounded-lg object-cover" />
                            </div>
                          )}
                        </div>

                        {/* Large Image */}
                        {ticketImageUrl && (
                          <div className="mt-2 rounded-lg overflow-hidden border border-[#1e1f22]">
                            <img src={ticketImageUrl} alt="Embed Image" className="w-full max-h-64 object-cover" />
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

                        <div className="mt-4 pt-2 flex flex-wrap gap-2">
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
                      </div>
                    </div>
                    <div className="pt-4 px-2 space-y-2 text-xs text-zinc-500">
                      <p>✨ When you click Save & Deploy, the bot will post this exact embed to the designated Panel Channel.</p>
                      <p>🔒 Tickets created will only be visible to the user who clicked the button and server administrators.</p>
                    </div>

                    {/* Ticket Thread Preview */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mt-4">Thread Preview (inside ticket)</h4>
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
                      <div className="grid gap-4 sm:grid-cols-2">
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

            {/* TAB CONTENT: MUSIC */}
            {activeTab === "music" && (
              <div className="space-y-8">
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

                <div className="grid gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-6 space-y-5">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Music size={18} className="text-emerald-400" />
                      24/7 Music Core
                    </h3>
                    
                    <form onSubmit={handleSaveMusic} className="space-y-4 p-5 rounded-xl border border-white/5 bg-white/5">
                      <div className="flex items-center justify-between pb-4 border-b border-white/5">
                        <div>
                          <label className="text-sm font-bold text-white">Enable 24/7 Music</label>
                          <p className="text-xs text-zinc-400">Bot will sit in the designated channel 24/7 and play music from links or names.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setMusicEnabled(!musicEnabled)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                            musicEnabled ? "bg-emerald-500" : "bg-zinc-600"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              musicEnabled ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-zinc-300">Target Voice Channels (Multiple allowed)</label>
                          <div className="max-h-48 overflow-y-auto bg-black/50 border border-white/10 rounded-lg p-2 space-y-1">
                            {guildVoiceChannels.length === 0 ? (
                              <div className="p-2 text-xs text-zinc-500">No voice channels found in server.</div>
                            ) : (
                              guildVoiceChannels.map((ch) => (
                                <label key={ch.id} className="flex items-center gap-3 p-2 rounded hover:bg-white/5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={musicVoiceChannelIds.includes(ch.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setMusicVoiceChannelIds([...musicVoiceChannelIds, ch.id]);
                                      } else {
                                        setMusicVoiceChannelIds(musicVoiceChannelIds.filter(id => id !== ch.id));
                                      }
                                    }}
                                    className="rounded border-white/20 bg-black/50 text-emerald-500 focus:ring-emerald-500/50"
                                  />
                                  <span className="text-sm text-zinc-300">🔊 {ch.name}</span>
                                </label>
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 flex justify-end">
                        <button
                          type="submit"
                          disabled={isMusicSubmit}
                          className="px-6 py-2 bg-white text-black font-bold rounded-lg hover:bg-zinc-200 transition-colors flex items-center gap-2 disabled:opacity-50"
                        >
                          {isMusicSubmit ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                          Deploy Setup
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Playlist Manager */}
                  <div className="lg:col-span-6 space-y-5">
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Sparkles size={18} className="text-purple-400" />
                      Saved Playlists Engine
                    </h3>

                    {playlistError && (
                      <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
                        ⚠️ {playlistError}
                      </div>
                    )}
                    {playlistSuccess && (
                      <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                        ✓ {playlistSuccess}
                      </div>
                    )}

                    {/* Create Playlist Form */}
                    <form onSubmit={handleCreatePlaylist} className="space-y-3 p-4 rounded-xl border border-white/5 bg-white/5">
                      <span className="text-xs font-bold text-white uppercase tracking-wider block">Create New Playlist</span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Playlist name (e.g. Chill, Gaming)"
                          value={newPlaylistName}
                          onChange={(e) => setNewPlaylistName(e.target.value)}
                          className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500/50"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 shrink-0"
                        >
                          <Plus size={14} /> Create
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Description (optional)"
                        value={newPlaylistDesc}
                        onChange={(e) => setNewPlaylistDesc(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500/50"
                      />
                      <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-400">
                        <input
                          type="checkbox"
                          checked={newPlaylistPublic}
                          onChange={(e) => setNewPlaylistPublic(e.target.checked)}
                          className="rounded border-white/20 bg-black/50 text-purple-500 focus:ring-purple-500/50"
                        />
                        <span>Make Playlist Public 🌐</span>
                      </label>
                    </form>

                    {/* Playlist List & Track Details */}
                    <div className="space-y-3 p-4 rounded-xl border border-white/5 bg-white/5">
                      <span className="text-xs font-bold text-white uppercase tracking-wider block">Your Saved Playlists ({playlists.length})</span>
                      {playlists.length === 0 ? (
                        <div className="text-xs text-zinc-500 py-3 text-center">No playlists created yet. Use the form above or bot `/playlist create`.</div>
                      ) : (
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {playlists.map((pl) => (
                            <div
                              key={pl._id}
                              className={`p-3 rounded-lg border transition-all ${
                                selectedPlaylistId === pl._id
                                  ? "border-purple-500/50 bg-purple-500/10"
                                  : "border-white/5 bg-black/30 hover:border-white/20"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <span className="text-xs font-bold text-white block">{pl.name} {pl.isPublic ? "🌐" : "🔒"}</span>
                                  <span className="text-[10px] text-zinc-400">{pl.tracks?.length || 0} tracks {pl.description ? `• ${pl.description}` : ""}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedPlaylistId(selectedPlaylistId === pl._id ? null : pl._id)}
                                    className="px-2.5 py-1 text-[10px] font-bold bg-white/10 hover:bg-white/20 text-white rounded transition-colors"
                                  >
                                    {selectedPlaylistId === pl._id ? "Close" : "Manage"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeletePlaylist(pl._id)}
                                    className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>

                              {/* Selected Playlist Track Manager */}
                              {selectedPlaylistId === pl._id && (
                                <div className="mt-3 pt-3 border-t border-white/10 space-y-3">
                                  <form onSubmit={handleAddTrack} className="space-y-2">
                                    <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider block">Add Song to {pl.name}</span>
                                    <input
                                      type="text"
                                      placeholder="Song Title"
                                      value={newTrackTitle}
                                      onChange={(e) => setNewTrackTitle(e.target.value)}
                                      className="w-full bg-black/50 border border-white/10 rounded px-2.5 py-1 text-xs text-white placeholder-zinc-500"
                                    />
                                    <div className="flex gap-2">
                                      <input
                                        type="text"
                                        placeholder="Song URL (YouTube, Spotify, etc.)"
                                        value={newTrackUrl}
                                        onChange={(e) => setNewTrackUrl(e.target.value)}
                                        className="flex-1 bg-black/50 border border-white/10 rounded px-2.5 py-1 text-xs text-white placeholder-zinc-500"
                                      />
                                      <button
                                        type="submit"
                                        className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded transition-colors"
                                      >
                                        Add
                                      </button>
                                    </div>
                                  </form>

                                  <div className="space-y-1 pt-1 max-h-36 overflow-y-auto">
                                    {(!pl.tracks || pl.tracks.length === 0) ? (
                                      <div className="text-[10px] text-zinc-500">No tracks in this playlist yet.</div>
                                    ) : (
                                      pl.tracks.map((t: any, idx: number) => (
                                        <div key={idx} className="flex items-center justify-between text-[11px] bg-black/40 p-1.5 rounded border border-white/5">
                                          <span className="text-zinc-300 truncate max-w-[200px]">{idx + 1}. {t.title}</span>
                                          <button
                                            type="button"
                                            onClick={() => handleRemoveTrack(pl._id, idx)}
                                            className="text-red-400 hover:text-red-300 text-[10px]"
                                          >
                                            Remove
                                          </button>
                                        </div>
                                      ))
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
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

                <div className="grid gap-6 md:grid-cols-3">
                  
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

                </div>
              </div>
            )}
          </div>
        </section>

        {/* Features Showcase */}
        <section id="features" className="py-20 border-t border-white/5">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold tracking-widest text-red-500 uppercase">SOVEREIGN SERVER CONTROL</span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              One Bot to Govern Them All.
            </h2>
            <p className="mt-4 text-zinc-400">
              Ghost bundles every critical management feature into a unified modular dashboard, 
              optimizing memory usage and reducing server ping times.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Shield,
                title: "Ghost Shield Protection",
                desc: "Defeats malicious raids, permission updates, mass kicks, and channel deletions instantly using auto-rollback snapshots.",
                glow: "glow-overlay-crimson",
                hoverClass: "glass-card-hover"
              },
              {
                icon: Hammer,
                title: "Professional Moderation",
                desc: "Integrated warn levels, temp-bans, mute frameworks, logs, regex filter automations, and note storage tools.",
                glow: "glow-overlay-blue",
                hoverClass: "glass-card-hover-blue"
              },
              {
                icon: Ticket,
                title: "Enterprise Ticket Center",
                desc: "Infinite panels, dynamic departments, interactive buttons, custom forms, rating reports, and HTML/PDF archives.",
                glow: "glow-overlay-crimson",
                hoverClass: "glass-card-hover"
              },
              {
                icon: UserCheck,
                title: "Rich Welcome / Boost Customizations",
                desc: "Creates dynamically composed Canvas welcome cards, rules verification logic, and custom boosts tracking.",
                glow: "glow-overlay-blue",
                hoverClass: "glass-card-hover-blue"
              },
              {
                icon: ScrollText,
                title: "Absolute Auditing Logs",
                desc: "Tracks edits, deletes, voice states, invite logs, ticket transitions, payment cycles, and dashboard configurations.",
                glow: "glow-overlay-crimson",
                hoverClass: "glass-card-hover"
              },
              {
                icon: Bot,
                title: "Ghost Intelligence (AI)",
                desc: "Scam detector systems, AI auto responses, toxicity filters, ticket support agent auto replies, and message summaries.",
                glow: "glow-overlay-blue",
                hoverClass: "glass-card-hover-blue"
              }
            ].map((feat, i) => (
              <div key={i} className={`relative overflow-hidden glass-card rounded-2xl p-6 border border-white/5 ${feat.hoverClass}`}>
                {/* Glow Background */}
                <div className={`absolute top-[-20%] left-[-20%] ${feat.glow} opacity-60`} />
                <div className="relative z-10">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/5 border border-white/10 mb-5">
                    <feat.icon className="h-6 w-6 text-zinc-100" />
                  </div>
                  <h3 className="text-lg font-bold text-white">{feat.title}</h3>
                  <p className="mt-3 text-sm text-zinc-400 leading-relaxed">{feat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-[#050508]/60 py-12">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-center justify-between gap-6 text-sm text-zinc-500">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-white">GHOST CORP</span>
            <span>&copy; {new Date().getFullYear()} All Rights Reserved.</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Discord Server</a>
          </div>
        </div>
      </footer>
        </>
      )}
    </div>
  );
}
