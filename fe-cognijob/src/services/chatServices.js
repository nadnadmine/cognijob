// Re-export dari conversationServices agar seluruh aplikasi memakai satu client API terpadu.
export {
  fetchConversations as getConversations,
  openConversation as createConversation,
  fetchConversationMessages as getMessages,
  sendMessage,
  markConversationRead,
} from './conversationServices';
