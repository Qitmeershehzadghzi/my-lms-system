import { useAuth } from "@/context/AuthContext";
import { ChatInbox } from "@/components/messages/ChatInbox";
import {
  threadsForParent,
  messagesForThread,
  messageContacts,
  sendMessage,
  markThreadRead,
} from "@/services/messageApi";

/** Parent ↔ class-teacher messaging — real-time via Socket.io. */
export default function ParentMessagesTeacher() {
  const { user } = useAuth();

  return (
    <ChatInbox
      fetchThreads={() => threadsForParent(user?.id)}
      fetchMessages={messagesForThread}
      fetchContacts={messageContacts}
      sendMessage={sendMessage}
      markThreadRead={markThreadRead}
    />
  );
}
