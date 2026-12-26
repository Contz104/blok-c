/**
 * BLOK C — Sistem Pengakhiran Utama, Pengakhiran Rahsia & Koleksi Ending (Phase 08 / Milestone 04–05)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Menilai pengakhiran berdasarkan gabungan keseluruhan state permainan
 * (keputusan pemain, Friend Trust & Safety, bukti ditemui, Story Flags,
 * kemajuan penyiasatan, interaksi watak dan pilihan akhir Chapter 07).
 * Tidak bergantung pada satu pemboleh ubah tunggal atau skor moral ringkas.
 */

import { GAME_CONFIG } from "../core/config.js";
import { EVENTS } from "../core/event-bus.js";
import { ERROR_SEVERITY } from "../core/error-handler.js";
import { CHAPTER_STATUS } from "../engine/story-engine.js";

function interpolateEndingText(text, playerName) {
  if (typeof text !== "string") return "";
  const safeName = (playerName && playerName.trim()) ? playerName.trim() : "Kau";
  return text.replace(/\{playerName\}/g, safeName);
}

export class EndingSystem {
  /**
   * @param {{
   *   config?: object,
   *   eventBus: import("../core/event-bus.js").EventBus,
   *   errorHandler?: import("../core/error-handler.js").ErrorHandler,
   *   stateManager: import("../core/state-manager.js").StateManager,
   *   storyEngine: import("../engine/story-engine.js").StoryEngine,
   *   evidenceSystem: import("./evidence.js").EvidenceSystem,
   *   relationship: import("./relationship.js").RelationshipSystem,
   *   playerFreedom: import("./player-freedom.js").PlayerFreedomSystem
   * }} options
   */
  constructor({
    config = GAME_CONFIG,
    eventBus,
    errorHandler = null,
    stateManager,
    storyEngine,
    evidenceSystem,
    relationship,
    playerFreedom
  }) {
    this._config = config;
    this._eventBus = eventBus;
    this._errorHandler = errorHandler;
    this._stateManager = stateManager;
    this._storyEngine = storyEngine;
    this._evidenceSystem = evidenceSystem;
    this._relationship = relationship;
    this._playerFreedom = playerFreedom;

    this._definitions = new Map();
    this._loaded = false;
    this._storageKeyOverride = null;
    this._boundEvents = false;
  }

  async init() {
    await this._loadEndingDefinitions(this._config.environment.dataPaths.endings);
    if (!this._boundEvents) {
      this._eventBus.on(EVENTS.CHAPTER_COMPLETED, ({ chapterId } = {}) => {
        if (chapterId === "chapter_07") {
          this.resolveAndRecordEnding();
        }
      });
      this._boundEvents = true;
    }
    return this.getCollectionSummary();
  }

  /**
   * Tetapkan kunci storan terasing untuk koleksi ending semasa ujian.
   * @param {string|null} customKey
   */
  setStorageKeyOverride(customKey = null) {
    this._storageKeyOverride = typeof customKey === "string" && customKey.trim() !== ""
      ? customKey.trim()
      : null;
  }

  getCollectionStorageKey() {
    return this._storageKeyOverride || this._config.save.endingCollectionKey || "blok_c_endings";
  }

  async _loadEndingDefinitions(path) {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Gagal memuatkan data pengakhiran (${path}): HTTP ${res.status}`);
    }
    const payload = await res.json();
    if (!payload || !Array.isArray(payload.endings) || payload.endings.length === 0) {
      throw new Error("Format fail endings.json tidak sah.");
    }

    this._definitions.clear();
    for (const item of payload.endings) {
      if (!item?.id || !item?.name || !item?.category) {
        throw new Error("Setiap rekod pengakhiran mesti mempunyai 'id', 'name' dan 'category'.");
      }
      this._definitions.set(item.id, Object.freeze({ ...item }));
    }
    this._loaded = true;
  }

  isLoaded() {
    return this._loaded;
  }

  getAllDefinitions() {
    return Array.from(this._definitions.values()).sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  getEndingDefinition(endingId) {
    return this._definitions.get(endingId) ?? null;
  }

  /**
   * Menilai gabungan penuh state permainan untuk menentukan pengakhiran yang paling tepat
   * dan selaras dengan keputusan pemain (4 Pengakhiran Utama + 1 Pengakhiran Rahsia).
   * @param {object} [stateOverride]
   */
  evaluateEnding(stateOverride = null) {
    const state = stateOverride || this._stateManager.getState();
    const flags = state.storyFlags || {};
    const rel = state.friendRelationship || { friend_trust: 50, friend_safety: 100 };
    const trust = Number(rel.friend_trust ?? 50);
    const safety = Number(rel.friend_safety ?? 100);

    const evidenceList = Array.isArray(state.evidence) ? state.evidence : [];
    const evIds = new Set(evidenceList.map((e) => (typeof e === "string" ? e : e?.id)).filter(Boolean));

    const chapterStates = state.storyProgress?.chapterStates || {};
    const ch07Done = chapterStates.chapter_07 === CHAPTER_STATUS.COMPLETED;

    const hasHiddenLetter = evIds.has("ev_hidden_letter");
    const hasCassette = evIds.has("ev_cassette_voice");
    const hasRecords = evIds.has("ev_student_records") || Boolean(flags.discoveredOldRecords);
    const hasExtraHistorical = evIds.has("ev_old_photo")
      || evIds.has("ev_disciplinary_memo")
      || evIds.has("ev_rooftop_initials")
      || evIds.has("ev_student_id");

    const understandsMystery = Boolean(
      flags.discoveredEntityPast
      || flags.discoveredStudentIdentity
      || (hasRecords && hasHiddenLetter)
    );

    const hasSecretDepth = Boolean(
      flags.discoveredOldRecords
      && flags.discoveredStudentIdentity
      && flags.discoveredEntityPast
      && flags.completedMainInvestigation
      && hasHiddenLetter
      && hasCassette
      && hasExtraHistorical
      && evIds.size >= 4
    );

    let chosenId = "the_forgotten";
    let matchedReasons = [];

    // 1. SECRET ENDING — SURAT YANG TIBA (Tambahan pilihan, syarat menyeluruh & bermakna)
    if (
      ch07Done
      && Boolean(flags.confrontedEntity)
      && hasSecretDepth
      && Boolean(flags.sharedTruthWithFriend)
      && !Boolean(flags.abandonedFriend)
      && trust >= 70
      && safety >= 75
      && Boolean(flags.choseHelpEntity)
      && Boolean(flags.choseRevealTruth)
    ) {
      chosenId = "secret_letter_delivered";
      matchedReasons = [
        "Keseluruhan penyiasatan 2009 lengkap bersama bukti tersembunyi utama (surat & rakaman kaset).",
        "Kepercayaan dan keselamatan Farid terpelihara serta kebenaran dikongsi bersama.",
        "Keputusan akhir membantu roh Hafizuddin dan mendedahkan kebenaran kepada keluarganya."
      ];
    }
    // 2. ENDING 04 — LAST NIGHT (Pengakhiran utama gelap berasaskan rahsia & penyembunyian kebenaran)
    else if (
      ch07Done
      && Boolean(flags.confrontedEntity)
      && (Boolean(flags.discoveredEntityPast) || hasHiddenLetter || hasCassette || (Boolean(flags.discoveredStudentIdentity) && Boolean(flags.withheldEvidence)))
      && (
        Boolean(flags.choseHideTruth)
        || (
          Boolean(flags.withheldEvidence)
          && Boolean(flags.hidTruthFromFriend)
          && !Boolean(flags.choseRevealTruth)
          && !Boolean(flags.choseProtectFriend)
          && !Boolean(flags.choseEscapeAlone)
        )
      )
    ) {
      chosenId = "last_night";
      matchedReasons = [
        "Mengetahui rahsia mendalam tragedi Ogos 2009 di sebalik Bilik Lama Terkunci.",
        "Memilih merahsiakan atau mengunci semula kebenaran BLOK C daripada pihak luar."
      ];
    }
    // 3. ENDING 03 — THE TRUTH (Pengakhiran utama pendedahan kebenaran & penyelesaian misteri)
    else if (
      ch07Done
      && Boolean(flags.confrontedEntity)
      && (understandsMystery || hasRecords)
      && (Boolean(flags.choseRevealTruth) || Boolean(flags.choseHelpEntity))
    ) {
      chosenId = "the_truth";
      matchedReasons = [
        "Identiti atau sejarah sebenar Hafizuddin bin Salleh berjaya dirungkai.",
        "Keputusan akhir membongkar kebenaran 2009 dan menuntut keadilan."
      ];
    }
    // 4. ENDING 01 — TOGETHER AGAIN (Pengakhiran utama keselamatan & persahabatan bersama Farid)
    else if (
      ch07Done
      && !Boolean(flags.abandonedFriend)
      && !Boolean(flags.choseEscapeAlone)
      && trust >= 45
      && safety >= 60
      && (
        Boolean(flags.choseProtectFriend)
        || (Boolean(flags.stayedWithFriend) && !Boolean(flags.choseHideTruth))
      )
    ) {
      chosenId = "together_again";
      matchedReasons = [
        "Keselamatan dan kepercayaan Farid dijaga dengan baik sepanjang malam di BLOK C.",
        "Keputusan akhir mengutamakan membawa Farid keluar dengan selamat."
      ];
    }
    // 5. ENDING 02 — THE FORGOTTEN (Pengakhiran utama misteri tidak selesai / beredar sendiri)
    else {
      chosenId = "the_forgotten";
      if (flags.choseEscapeAlone) {
        matchedReasons.push("Memilih meninggalkan kemelut BLOK C dan mengutamakan keselamatan diri sendiri.");
      }
      if (!understandsMystery) {
        matchedReasons.push("Misteri kehilangan pelajar sesi 2009 tidak dirungkai sepenuhnya.");
      }
      if (flags.abandonedFriend || trust < 45 || safety < 60) {
        matchedReasons.push("Hubungan atau keadaan Farid tidak cukup kukuh untuk keluar bersama.");
      }
      if (matchedReasons.length === 0) {
        matchedReasons.push("Kisah lama BLOK C dibiarkan berakhir tanpa penyelesaian penuh.");
      }
    }

    const def = this.getEndingDefinition(chosenId);
    const playerName = state.player?.name || "Pelajar";
    const characterOutcomes = this.buildCharacterOutcomes(chosenId, state);
    const stats = this.buildEndingStatistics(state);

    const evaluated = {
      endingId: def.id,
      code: def.code,
      name: def.name,
      malaySubtitle: def.malaySubtitle || "",
      category: def.category,
      description: interpolateEndingText(def.description, playerName),
      epilogueQuote: interpolateEndingText(def.epilogueQuote, playerName),
      epilogueParagraphs: (def.epilogueParagraphs || []).map((p) => interpolateEndingText(p, playerName)),
      matchedReasons,
      characterOutcomes,
      statistics: stats,
      evaluatedAt: new Date().toISOString()
    };

    this._eventBus.emit(EVENTS.ENDING_EVALUATED, evaluated);
    return evaluated;
  }

  /**
   * Menilai pengakhiran semasa, menyimpannya ke dalam Game State dan Koleksi Ending LocalStorage.
   */
  resolveAndRecordEnding() {
    const result = this.evaluateEnding();
    this._stateManager.setEndingOutcome(result);

    const recordInfo = this._saveToCollection(result);
    this._eventBus.emit(EVENTS.ENDING_UNLOCKED, {
      endingId: result.endingId,
      code: result.code,
      name: result.name,
      category: result.category,
      firstTime: recordInfo.firstTime,
      result
    });

    return {
      ...result,
      firstTimeUnlocked: recordInfo.firstTime
    };
  }

  /**
   * Menjana kesudahan dinamik bagi setiap watak utama agar 100% konsisten dengan pilihan pemain.
   */
  buildCharacterOutcomes(endingId, state) {
    const flags = state.storyFlags || {};
    const rel = state.friendRelationship || { friend_trust: 50, friend_safety: 100 };
    const trust = Number(rel.friend_trust ?? 50);
    const safety = Number(rel.friend_safety ?? 100);
    const playerName = state.player?.name || "Protagonis";

    // Protagonis
    let protagonistText = `${playerName} meninggalkan BLOK C dengan ingatan malam-malam panjang yang sukar dipadamkan.`;
    if (endingId === "secret_letter_delivered") {
      protagonistText = `${playerName} melengkapkan penyiasatan sehingga ke akar umbi dan membawa ketenangan sebenar kepada kisah 2009.`;
    } else if (endingId === "the_truth") {
      protagonistText = `${playerName} berani mendedahkan kebenaran kes 2009 walaupun berdepan tekanan pihak asrama.`;
    } else if (endingId === "together_again") {
      protagonistText = `${playerName} memilih melindungi sahabatnya di atas segala risiko misteri lama.`;
    } else if (endingId === "last_night") {
      protagonistText = `${playerName} membawa rahsia gelap 2009 dalam diam, terikat dengan kenangan sunyi BLOK C.`;
    } else if (flags.choseEscapeAlone) {
      protagonistText = `${playerName} memilih keselamatan diri sendiri dan menjauhkan diri daripada segala gangguan di asrama.`;
    }

    // Farid (Sahabat Baik)
    let faridText = "Keadaan Farid kekal tidak menentu selepas malam kemuncak di BLOK C.";
    if (endingId === "secret_letter_delivered" || endingId === "together_again") {
      faridText = `Farid selamat sepenuhnya (Kepercayaan ${trust}/100, Keselamatan ${safety}/100) dan kekal menjadi sahabat rapat kau selepas meninggalkan BLOK C.`;
    } else if (endingId === "the_truth") {
      if (!flags.abandonedFriend && trust >= 50 && safety >= 60) {
        faridText = `Farid berdiri di sisi kau ketika kebenaran didedahkan dan akhirnya bebas daripada gangguan yang menghantuinya.`;
      } else if (flags.abandonedFriend || trust < 40) {
        faridText = "Farid terselamat dan berpindah dormitori, namun jarak antara kau dan dia tidak lagi sama selepas malam-malam yang renggang.";
      } else {
        faridText = "Farid mengambil masa untuk pulih daripada ketakutan, tetapi lega apabila mengetahui punca sebenar gangguan itu.";
      }
    } else if (endingId === "last_night") {
      if (flags.hidTruthFromFriend || flags.liedToFriend) {
        faridText = "Farid merasakan ada sesuatu yang kau sembunyikan sehingga ke penghujung, lalu memilih berpindah keluar dari BLOK C.";
      } else {
        faridText = "Farid terselamat tetapi masih sering terjaga waktu malam, tertanya-tanya sama ada perkara di tingkat bawah benar-benar tamat.";
      }
    } else {
      if (flags.abandonedFriend || safety < 55) {
        faridText = "Selepas ditinggalkan dalam keadaan berisiko, Farid mengambil cuti panjang dan nasibnya selepas keluar dari sekolah kekal tanpa khabar pasti.";
      } else {
        faridText = "Farid meminta pertukaran asrama secepat mungkin dan enggan lagi menyebut apa-apa tentang BLOK C.";
      }
    }

    // Cikgu Razak (Warden)
    let wardenText = "Cikgu Razak terus bertugas di BLOK C sambil mengekalkan peraturan ketat waktu malam.";
    if (endingId === "secret_letter_delivered") {
      wardenText = "Cikgu Razak akhirnya mengaku dan memberi kerjasama penuh kepada siasatan rasmi mengenai arahan penutupan kes 2009.";
    } else if (endingId === "the_truth") {
      wardenText = flags.doubtedWarden
        ? "Cikgu Razak dipanggil memberi penjelasan penuh apabila rekod 2009 dibuka semula."
        : "Cikgu Razak akur apabila kebenaran 2009 akhirnya terdedah dan tidak lagi dapat disembunyikan.";
    } else if (endingId === "last_night") {
      wardenText = "Cikgu Razak kekal berdiam diri, menyedari kau juga memilih untuk tidak membuka semula pintu lama di tingkat bawah.";
    }

    // Hafizuddin (Entiti BLOK C)
    let entityText = "Roh Hafizuddin masih berlegar senyap di hujung koridor tingkat dua, menunggu seseorang yang tidak berpaling.";
    if (endingId === "secret_letter_delivered") {
      entityText = "Setelah surat 13 Ogos 2009 sampai kepada keluarganya, roh Hafizuddin akhirnya bebas dan tenang buat selama-lamanya.";
    } else if (endingId === "the_truth") {
      entityText = "Apabila namanya dibersihkan daripada tuduhan melarikan diri, kehadiran Hafizuddin di BLOK C perlahan-lahan lenyap dengan tenang.";
    } else if (endingId === "together_again") {
      entityText = "Hafizuddin membiarkan kau dan Farid pergi tanpa halangan, namun kisah penuhnya di tingkat bawah masih menanti penamat sebenar.";
    } else if (endingId === "last_night") {
      entityText = "Oleh sebab kebenarannya dikunci semula, kehadiran Hafizuddin kekal menghantui kesunyian BLOK C setiap malam.";
    }

    return [
      { role: "Protagonis", name: playerName, outcome: protagonistText },
      { role: "Sahabat Baik", name: "Farid", outcome: faridText },
      { role: "Warden Asrama", name: "Cikgu Razak", outcome: wardenText },
      { role: "Bekas Pelajar (2009)", name: "Hafizuddin bin Salleh", outcome: entityText }
    ];
  }

  buildEndingStatistics(state) {
    const chapterStates = state.storyProgress?.chapterStates || {};
    const completedChapters = Object.values(chapterStates).filter((s) => s === CHAPTER_STATUS.COMPLETED).length;
    const rel = state.friendRelationship || { friend_trust: 50, friend_safety: 100 };
    const freedom = state.playerFreedom || {};
    const evidenceCount = Array.isArray(state.evidence) ? state.evidence.length : 0;
    const totalEvidenceDefs = this._evidenceSystem ? this._evidenceSystem.getAllDefinitions().length : 10;
    const decisionsCount = Array.isArray(freedom.decisionHistory) ? freedom.decisionHistory.length : 0;
    const visitedCount = Array.isArray(state.exploration?.visitedLocations) ? state.exploration.visitedLocations.length : 1;

    return {
      completedChapters,
      totalChapters: 7,
      friendTrust: Number(rel.friend_trust ?? 50),
      friendSafety: Number(rel.friend_safety ?? 100),
      evidenceDiscovered: evidenceCount,
      evidenceTotal: totalEvidenceDefs,
      decisionsRecorded: decisionsCount,
      locationsVisited: visitedCount,
      activeRoute: freedom.activeRoute || "undecided",
      fearFinal: Number(state.playerStatus?.fear ?? 0),
      playtimeSeconds: Number(state.playtimeSeconds ?? 0)
    };
  }

  _readCollectionStore() {
    if (typeof window === "undefined" || !window.localStorage) {
      return { version: 1, unlocked: {} };
    }
    try {
      const raw = window.localStorage.getItem(this.getCollectionStorageKey());
      if (!raw) return { version: 1, unlocked: {} };
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || typeof parsed.unlocked !== "object") {
        return { version: 1, unlocked: {} };
      }
      return parsed;
    } catch (error) {
      this._reportWarning(error, "Koleksi pengakhiran rosak dan dipulihkan kepada keadaan kosong.");
      return { version: 1, unlocked: {} };
    }
  }

  _writeCollectionStore(store) {
    if (typeof window === "undefined" || !window.localStorage) return false;
    try {
      window.localStorage.setItem(this.getCollectionStorageKey(), JSON.stringify(store));
      return true;
    } catch (error) {
      this._reportWarning(error, "Gagal menyimpan koleksi pengakhiran ke LocalStorage.");
      return false;
    }
  }

  _saveToCollection(evaluatedResult) {
    const store = this._readCollectionStore();
    const existing = store.unlocked[evaluatedResult.endingId];
    const nowIso = new Date().toISOString();
    const firstTime = !existing;

    store.unlocked[evaluatedResult.endingId] = {
      endingId: evaluatedResult.endingId,
      code: evaluatedResult.code,
      name: evaluatedResult.name,
      category: evaluatedResult.category,
      firstUnlockedAt: existing?.firstUnlockedAt || nowIso,
      lastUnlockedAt: nowIso,
      timesReached: (existing?.timesReached || 0) + 1,
      lastPlayerName: evaluatedResult.characterOutcomes?.[0]?.name || "Pelajar",
      lastStatistics: evaluatedResult.statistics
    };

    this._writeCollectionStore(store);
    return { firstTime, record: store.unlocked[evaluatedResult.endingId] };
  }

  /**
   * Mengembalikan senarai penuh koleksi pengakhiran tanpa mendedahkan spoiler bagi yang masih terkunci.
   */
  getCollectionView() {
    const store = this._readCollectionStore();
    const defs = this.getAllDefinitions();

    const items = defs.map((def) => {
      const unlockedRec = store.unlocked[def.id] || null;
      const unlocked = Boolean(unlockedRec);

      if (unlocked) {
        return {
          id: def.id,
          code: def.code,
          name: def.name,
          malaySubtitle: def.malaySubtitle,
          category: def.category,
          unlocked: true,
          description: def.description,
          epilogueQuote: def.epilogueQuote,
          epilogueParagraphs: def.epilogueParagraphs,
          firstUnlockedAt: unlockedRec.firstUnlockedAt,
          lastUnlockedAt: unlockedRec.lastUnlockedAt,
          timesReached: unlockedRec.timesReached,
          lastPlayerName: unlockedRec.lastPlayerName,
          lastStatistics: unlockedRec.lastStatistics
        };
      }

      // Elak bocor spoiler (terutamanya bagi Pengakhiran Rahsia)
      if (def.category === "secret" || def.hiddenUntilUnlocked) {
        return {
          id: def.id,
          code: "RAHSIA",
          name: "???",
          malaySubtitle: "Pengakhiran Tersembunyi",
          category: "secret",
          unlocked: false,
          description: "Pengakhiran tersembunyi ini belum ditemui. Terokai sejarah BLOK C dengan teliti.",
          firstUnlockedAt: null,
          timesReached: 0
        };
      }

      return {
        id: def.id,
        code: def.code,
        name: def.name,
        malaySubtitle: "Belum Dibuka",
        category: def.category,
        unlocked: false,
        description: def.lockedHint || "Pengakhiran ini belum dibuka.",
        firstUnlockedAt: null,
        timesReached: 0
      };
    });

    const mainItems = items.filter((i) => i.category === "main");
    const secretItems = items.filter((i) => i.category === "secret");

    return {
      items,
      mainUnlockedCount: mainItems.filter((i) => i.unlocked).length,
      mainTotalCount: mainItems.length,
      secretUnlockedCount: secretItems.filter((i) => i.unlocked).length,
      secretTotalCount: secretItems.length,
      totalUnlockedCount: items.filter((i) => i.unlocked).length,
      totalCount: items.length
    };
  }

  getCollectionSummary() {
    const view = this.getCollectionView();
    return {
      mainUnlockedCount: view.mainUnlockedCount,
      mainTotalCount: view.mainTotalCount,
      secretUnlockedCount: view.secretUnlockedCount,
      secretTotalCount: view.secretTotalCount,
      unlockedIds: view.items.filter((i) => i.unlocked).map((i) => i.id)
    };
  }

  clearCollectionForTest() {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(this.getCollectionStorageKey());
    }
  }

  _reportWarning(error, userMessage) {
    if (this._errorHandler) {
      this._errorHandler.handle(error, {
        source: "EndingSystem",
        severity: ERROR_SEVERITY.WARNING,
        code: "ENDING_STORE_WARNING",
        userMessage
      });
    }
  }
}
