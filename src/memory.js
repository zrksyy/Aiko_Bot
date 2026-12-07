const MAX_MESSAGES_PER_GROUP = 12;
const MAX_GROUPS = 100;
const MAX_MESSAGE_LENGTH = 1000;

class GroupMemory {
  constructor({ maxMessagesPerGroup = MAX_MESSAGES_PER_GROUP, maxGroups = MAX_GROUPS } = {}) {
    this.maxMessagesPerGroup = maxMessagesPerGroup;
    this.maxGroups = maxGroups;
    this.groups = new Map();
  }

  getHistory(groupId) {
    const group = this.groups.get(groupId);
    if (!group) return [];

    group.lastActivity = Date.now();
    this.groups.delete(groupId);
    this.groups.set(groupId, group);
    return group.messages.map((message) => ({ ...message }));
  }

  addMessage(groupId, role, content) {
    if (!groupId || (role !== "user" && role !== "assistant")) {
      throw new TypeError("Group ID dan role percakapan harus valid.");
    }
    if (typeof content !== "string" || !content.trim()) return;

    let group = this.groups.get(groupId);
    if (!group) group = { messages: [], lastActivity: Date.now() };
    group.messages.push({
      role,
      content: content.trim().slice(0, MAX_MESSAGE_LENGTH),
    });
    group.messages = group.messages.slice(-this.maxMessagesPerGroup);
    group.lastActivity = Date.now();

    this.groups.delete(groupId);
    this.groups.set(groupId, group);

    while (this.groups.size > this.maxGroups) {
      this.groups.delete(this.groups.keys().next().value);
    }
  }
}

module.exports = { GroupMemory };
