/**
 * BLOK C — Sistem Hubungan Kawan Baik (Phase 03 / Milestone 03)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Mengurus nilai friend_trust, friend_safety, friend_clues dan friend_story_flags
 * dengan had nilai munasabah (0–100) serta pemancaran event perubahan hubungan.
 */

import { EVENTS } from "../core/event-bus.js";

export class RelationshipSystem {
  /**
   * @param {{ config: object, stateManager: import("../core/state-manager.js").StateManager, eventBus: import("../core/event-bus.js").EventBus }} options
   */
  constructor({ config, stateManager, eventBus }) {
    this._config = config;
    this._stateManager = stateManager;
    this._eventBus = eventBus;
  }

  init() {
    return this.getSnapshot();
  }

  getSnapshot() {
    const rel = this._stateManager.getSection("friendRelationship");
    return {
      ...rel,
      trustTier: this.getTrustTier(rel.friend_trust),
      safetyTier: this.getSafetyTier(rel.friend_safety)
    };
  }

  getTrust() {
    return this._stateManager.getSection("friendRelationship").friend_trust;
  }

  getSafety() {
    return this._stateManager.getSection("friendRelationship").friend_safety;
  }

  getClues() {
    return this._stateManager.getSection("friendRelationship").friend_clues;
  }

  hasClue(clueId) {
    return this.getClues().some((entry) => (typeof entry === "string" ? entry === clueId : entry.id === clueId));
  }

  getFriendFlag(flagKey) {
    const flags = this._stateManager.getSection("friendRelationship").friend_story_flags;
    return Boolean(flags[flagKey]);
  }

  /**
   * Ubah tahap kepercayaan kawan secara relatif (terkawal dalam had 0–100).
   * @param {number} delta
   * @param {string} [reason]
   */
  adjustTrust(delta, reason = "") {
    const numeric = Number(delta);
    if (!Number.isFinite(numeric) || numeric === 0) {
      return this.getSnapshot();
    }

    const before = this.getTrust();
    const updated = this._stateManager.updateFriendRelationship({
      friend_trust: before + numeric
    });

    this._emitChange("friend_trust", before, updated.friend_trust, reason);
    return this.getSnapshot();
  }

  /**
   * Ubah tahap keselamatan kawan secara relatif (terkawal dalam had 0–100).
   * @param {number} delta
   * @param {string} [reason]
   */
  adjustSafety(delta, reason = "") {
    const numeric = Number(delta);
    if (!Number.isFinite(numeric) || numeric === 0) {
      return this.getSnapshot();
    }

    const before = this.getSafety();
    const updated = this._stateManager.updateFriendRelationship({
      friend_safety: before + numeric
    });

    this._emitChange("friend_safety", before, updated.friend_safety, reason);
    return this.getSnapshot();
  }

  /**
   * Rekod petunjuk yang ditemui atau dibincangkan bersama kawan baik (tanpa duplikasi).
   * @param {string} clueId
   * @param {string} [summary]
   */
  addClue(clueId, summary = "") {
    if (typeof clueId !== "string" || clueId.trim() === "") {
      throw new TypeError("ID petunjuk kawan mestilah rentetan teks yang sah.");
    }

    if (this.hasClue(clueId)) {
      return false;
    }

    const rel = this._stateManager.getSection("friendRelationship");
    const nextClues = [
      ...rel.friend_clues,
      {
        id: clueId.trim(),
        summary: summary || clueId.trim(),
        recordedAt: new Date().toISOString()
      }
    ];

    this._stateManager.updateFriendRelationship({ friend_clues: nextClues });
    this._emitChange("friend_clues", rel.friend_clues.length, nextClues.length, summary || clueId);
    return true;
  }

  /**
   * Tetapkan flag khusus hubungan kawan (friend_story_flags).
   * @param {string} flagKey
   * @param {boolean} value
   */
  setFriendFlag(flagKey, value) {
    if (typeof flagKey !== "string" || flagKey.trim() === "") {
      throw new TypeError("Nama friend_story_flag mestilah rentetan teks yang sah.");
    }

    const rel = this._stateManager.getSection("friendRelationship");
    const prev = Boolean(rel.friend_story_flags[flagKey]);
    const next = Boolean(value);

    const nextFlags = {
      ...rel.friend_story_flags,
      [flagKey]: next
    };

    this._stateManager.updateFriendRelationship({ friend_story_flags: nextFlags });
    if (prev !== next) {
      this._emitChange(`friend_story_flags.${flagKey}`, prev, next, "");
    }
    return next;
  }

  getTrustTier(value = this.getTrust()) {
    if (value >= 80) return "Sangat Percaya";
    if (value >= 60) return "Akrab";
    if (value >= 35) return "Biasa";
    return "Renggang";
  }

  getSafetyTier(value = this.getSafety()) {
    if (value >= 80) return "Selamat";
    if (value >= 55) return "Waspada";
    if (value >= 30) return "Berisiko";
    return "Bahaya";
  }

  _emitChange(field, previousValue, newValue, reason) {
    this._eventBus?.emit(EVENTS.RELATIONSHIP_CHANGED, {
      field,
      previousValue,
      newValue,
      reason,
      snapshot: this.getSnapshot()
    });
  }
}
