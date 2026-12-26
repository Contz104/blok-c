/**
 * BLOK C — Penilai Syarat Dialog & Perkembangan Cerita (Phase 03 / Milestone 04)
 * Developer: Starless Studio
 * Creator: Contz
 *
 * Menilai pelbagai syarat (Story Flags, chapter, inventori, bukti, Friend Trust,
 * Friend Safety, keputusan terdahulu, petunjuk kawan, lokasi, serta gabungan AND/OR/NOT).
 */

function hasItem(collection, targetId) {
  if (!Array.isArray(collection)) return false;
  return collection.some((item) => (typeof item === "string" ? item === targetId : item?.id === targetId));
}

function getChapterOrder(chapterId, chaptersList = []) {
  const found = chaptersList.find((c) => c.id === chapterId);
  if (found && Number.isInteger(found.order)) {
    return found.order;
  }
  const match = typeof chapterId === "string" ? chapterId.match(/(\d+)$/) : null;
  return match ? Number(match[1]) : 0;
}

/**
 * Menilai satu objek syarat terhadap konteks permainan semasa.
 * @param {object|null|undefined} conditions
 * @param {{ state: object, chapters?: object[] }} context
 * @returns {boolean}
 */
export function evaluateConditions(conditions, context) {
  if (!conditions || typeof conditions !== "object" || Object.keys(conditions).length === 0) {
    return true;
  }

  const state = context?.state;
  if (!state) {
    return false;
  }

  const chapters = Array.isArray(context?.chapters) ? context.chapters : [];

  // 1. Gabungan logik (multiple conditions)
  if (Array.isArray(conditions.allOf)) {
    if (!conditions.allOf.every((sub) => evaluateConditions(sub, context))) {
      return false;
    }
  }

  if (Array.isArray(conditions.anyOf)) {
    if (!conditions.anyOf.some((sub) => evaluateConditions(sub, context))) {
      return false;
    }
  }

  if (conditions.not && typeof conditions.not === "object") {
    if (evaluateConditions(conditions.not, context)) {
      return false;
    }
  }

  // 2. Story Flags
  if (conditions.flags && typeof conditions.flags === "object") {
    const flags = state.storyFlags || {};
    for (const [flagId, expected] of Object.entries(conditions.flags)) {
      if (Boolean(flags[flagId]) !== Boolean(expected)) {
        return false;
      }
    }
  }

  // 3. Chapter semasa
  if (conditions.chapter !== undefined) {
    const currentChapter = state.currentChapter;
    const currentOrder = getChapterOrder(currentChapter, chapters);

    if (typeof conditions.chapter === "string") {
      if (currentChapter !== conditions.chapter) return false;
    } else if (conditions.chapter && typeof conditions.chapter === "object") {
      if (conditions.chapter.eq && currentChapter !== conditions.chapter.eq) return false;
      if (Array.isArray(conditions.chapter.in) && !conditions.chapter.in.includes(currentChapter)) return false;
      if (Number.isFinite(conditions.chapter.minOrder) && currentOrder < conditions.chapter.minOrder) return false;
      if (Number.isFinite(conditions.chapter.maxOrder) && currentOrder > conditions.chapter.maxOrder) return false;
    }
  }

  // 4. Status chapter tertentu (LOCKED / ACTIVE / COMPLETED)
  if (conditions.chapterStatus && typeof conditions.chapterStatus === "object") {
    const chapterStates = state.storyProgress?.chapterStates || {};
    for (const [chapId, expectedStatus] of Object.entries(conditions.chapterStatus)) {
      if (chapterStates[chapId] !== expectedStatus) {
        return false;
      }
    }
  }

  // 5. Item dalam Inventory
  if (Array.isArray(conditions.inventory)) {
    for (const itemId of conditions.inventory) {
      if (!hasItem(state.inventory, itemId)) return false;
    }
  }

  if (Array.isArray(conditions.missingInventory)) {
    for (const itemId of conditions.missingInventory) {
      if (hasItem(state.inventory, itemId)) return false;
    }
  }

  // 6. Bukti yang dijumpai / terlepas
  if (Array.isArray(conditions.evidence)) {
    for (const evidenceId of conditions.evidence) {
      if (!hasItem(state.evidence, evidenceId)) return false;
    }
  }

  if (Array.isArray(conditions.missingEvidence)) {
    for (const evidenceId of conditions.missingEvidence) {
      if (hasItem(state.evidence, evidenceId)) return false;
    }
  }

  // 7. Friend Trust & Friend Safety
  const rel = state.friendRelationship || {};
  if (conditions.friendTrust && typeof conditions.friendTrust === "object") {
    const trust = Number(rel.friend_trust ?? 0);
    if (Number.isFinite(conditions.friendTrust.min) && trust < conditions.friendTrust.min) return false;
    if (Number.isFinite(conditions.friendTrust.max) && trust > conditions.friendTrust.max) return false;
  }

  if (conditions.friendSafety && typeof conditions.friendSafety === "object") {
    const safety = Number(rel.friend_safety ?? 0);
    if (Number.isFinite(conditions.friendSafety.min) && safety < conditions.friendSafety.min) return false;
    if (Number.isFinite(conditions.friendSafety.max) && safety > conditions.friendSafety.max) return false;
  }

  // 8. Petunjuk & flag khusus hubungan kawan
  if (Array.isArray(conditions.friendClues)) {
    for (const clueId of conditions.friendClues) {
      if (!hasItem(rel.friend_clues, clueId)) return false;
    }
  }

  if (conditions.friendFlags && typeof conditions.friendFlags === "object") {
    const fFlags = rel.friend_story_flags || {};
    for (const [key, expected] of Object.entries(conditions.friendFlags)) {
      if (Boolean(fFlags[key]) !== Boolean(expected)) return false;
    }
  }

  // 9. Keputusan terdahulu & maklumat diketahui
  const decisions = state.storyProgress?.decisionsMade || [];
  if (Array.isArray(conditions.decisions)) {
    for (const decId of conditions.decisions) {
      if (!decisions.includes(decId)) return false;
    }
  }

  if (Array.isArray(conditions.missingDecisions)) {
    for (const decId of conditions.missingDecisions) {
      if (decisions.includes(decId)) return false;
    }
  }

  const knownInfo = state.storyProgress?.knownInfo || [];
  if (Array.isArray(conditions.knownInfo)) {
    for (const infoId of conditions.knownInfo) {
      if (!knownInfo.includes(infoId)) return false;
    }
  }

  // 10. Lokasi semasa
  if (conditions.location !== undefined) {
    if (typeof conditions.location === "string" && state.currentLocation !== conditions.location) {
      return false;
    }
    if (Array.isArray(conditions.location) && !conditions.location.includes(state.currentLocation)) {
      return false;
    }
  }

  // 11. Player Freedom: Laluan cerita, cabang alternatif, tindakan, personaliti & optional objectives
  const freedom = state.playerFreedom || {};

  if (conditions.route !== undefined) {
    if (typeof conditions.route === "string" && freedom.activeRoute !== conditions.route) {
      return false;
    }
    if (Array.isArray(conditions.route) && !conditions.route.includes(freedom.activeRoute)) {
      return false;
    }
  }

  if (Array.isArray(conditions.branches)) {
    const unlocked = freedom.unlockedBranches || [];
    const closed = freedom.closedBranches || [];
    for (const branchId of conditions.branches) {
      if (!unlocked.includes(branchId) || closed.includes(branchId)) return false;
    }
  }

  if (Array.isArray(conditions.missingBranches)) {
    const unlocked = freedom.unlockedBranches || [];
    const closed = freedom.closedBranches || [];
    for (const branchId of conditions.missingBranches) {
      if (unlocked.includes(branchId) && !closed.includes(branchId)) return false;
    }
  }

  if (Array.isArray(conditions.closedBranches)) {
    const closed = freedom.closedBranches || [];
    for (const branchId of conditions.closedBranches) {
      if (!closed.includes(branchId)) return false;
    }
  }

  if (Array.isArray(conditions.notClosedBranches)) {
    const closed = freedom.closedBranches || [];
    for (const branchId of conditions.notClosedBranches) {
      if (closed.includes(branchId)) return false;
    }
  }

  if (Array.isArray(conditions.actions)) {
    for (const actionId of conditions.actions) {
      if (!hasItem(freedom.actions, actionId)) return false;
    }
  }

  if (Array.isArray(conditions.missingActions)) {
    for (const actionId of conditions.missingActions) {
      if (hasItem(freedom.actions, actionId)) return false;
    }
  }

  if (conditions.traits && typeof conditions.traits === "object") {
    const traits = freedom.personalityTraits || {};
    for (const [traitKey, bounds] of Object.entries(conditions.traits)) {
      const val = Number(traits[traitKey] ?? 0);
      if (bounds && typeof bounds === "object") {
        if (Number.isFinite(bounds.min) && val < bounds.min) return false;
        if (Number.isFinite(bounds.max) && val > bounds.max) return false;
      }
    }
  }

  if (conditions.optionalObjectives && typeof conditions.optionalObjectives === "object") {
    const objectives = freedom.optionalObjectives || {};
    for (const [objId, expectedStatus] of Object.entries(conditions.optionalObjectives)) {
      const actualStatus = objectives[objId]?.status ?? null;
      if (actualStatus !== expectedStatus) return false;
    }
  }

  // 12. Player Status & Horror System (Fear, Condition, Focus, Paranormal Events)
  const pStatus = state.playerStatus || {};
  if (conditions.fear && typeof conditions.fear === "object") {
    const fearVal = Number(pStatus.fear ?? 0);
    if (Number.isFinite(conditions.fear.min) && fearVal < conditions.fear.min) return false;
    if (Number.isFinite(conditions.fear.max) && fearVal > conditions.fear.max) return false;
  }

  if (conditions.condition && typeof conditions.condition === "object") {
    const condVal = Number(pStatus.condition ?? 100);
    if (Number.isFinite(conditions.condition.min) && condVal < conditions.condition.min) return false;
    if (Number.isFinite(conditions.condition.max) && condVal > conditions.condition.max) return false;
  }

  if (conditions.focus && typeof conditions.focus === "object") {
    const focusVal = Number(pStatus.focus ?? 100);
    if (Number.isFinite(conditions.focus.min) && focusVal < conditions.focus.min) return false;
    if (Number.isFinite(conditions.focus.max) && focusVal > conditions.focus.max) return false;
  }

  const horrorState = state.horror || {};
  if (Array.isArray(conditions.completedEvents)) {
    const done = horrorState.completedEvents || [];
    for (const evtId of conditions.completedEvents) {
      if (!done.includes(evtId)) return false;
    }
  }

  if (Array.isArray(conditions.ignoredEvents)) {
    const ignored = horrorState.ignoredEvents || [];
    for (const evtId of conditions.ignoredEvents) {
      if (!ignored.includes(evtId)) return false;
    }
  }

  return true;
}
