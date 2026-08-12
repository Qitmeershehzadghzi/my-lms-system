import { ChatInbox } from "@/components/messages/ChatInbox";
import {
  messageThreads,
  messagesForThread,
  messageContacts,
  sendMessage,
  markThreadRead,
} from "@/services/messageApi";

/** Teacher ↔ parent messaging — real-time via Socket.io. */
export default function TeacherMessages() {
  return (
    <ChatInbox
      fetchThreads={messageThreads}
      fetchMessages={messagesForThread}
      fetchContacts={messageContacts}
      sendMessage={sendMessage}
      markThreadRead={markThreadRead}
    />
  );
}
