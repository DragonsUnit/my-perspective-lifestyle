import { useState, useEffect, useRef } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  Send, 
  MessageSquare, 
  User,
  Clock,
  CheckCheck,
  ArrowLeft
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  conversation_id: string;
  business_id: string;
  customer_id: string;
  booking_id: string | null;
  sender_type: string;
  message: string;
  attachments: unknown;
  is_read: boolean;
  created_at: string;
}

interface Conversation {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  booking_id: string | null;
  booking_reference: string | null;
  last_message: string;
  last_message_time: string;
  unread_count: number;
}

export default function BusinessMessages() {
  const { profile } = useOutletContext<{ profile: any }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [filterTab, setFilterTab] = useState("all");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profile?.id) {
      fetchConversations();
      subscribeToMessages();
    }
  }, [profile?.id]);

  useEffect(() => {
    // Check URL for conversation parameter
    const conversationId = searchParams.get("conversation");
    if (conversationId && conversations.length > 0) {
      const conv = conversations.find(c => c.id === conversationId);
      if (conv) {
        selectConversation(conv);
      }
    }
  }, [searchParams, conversations]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchConversations = async () => {
    try {
      // Fetch all messages for this business and group by conversation
      const { data: messagesData, error } = await supabase
        .from("business_messages")
        .select("*")
        .eq("business_id", profile.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Group messages by conversation_id
      const conversationMap = new Map<string, Message[]>();
      messagesData?.forEach((msg) => {
        const existing = conversationMap.get(msg.conversation_id) || [];
        conversationMap.set(msg.conversation_id, [...existing, msg]);
      });

      // Fetch customer details from bookings or create placeholder
      const conversationList: Conversation[] = [];
      
      for (const [convId, msgs] of conversationMap) {
        const latestMsg = msgs[0];
        const unreadCount = msgs.filter(m => m.sender_type === "customer" && !m.is_read).length;
        
        // Try to get customer info from a linked booking
        let customerName = "Customer";
        let customerEmail = "";
        let bookingReference = null;
        
        if (latestMsg.booking_id) {
          const { data: booking } = await supabase
            .from("business_bookings")
            .select("customer_name, customer_email, booking_reference")
            .eq("id", latestMsg.booking_id)
            .single();
          
          if (booking) {
            customerName = booking.customer_name;
            customerEmail = booking.customer_email;
            bookingReference = booking.booking_reference;
          }
        }
        
        conversationList.push({
          id: convId,
          customer_id: latestMsg.customer_id,
          customer_name: customerName,
          customer_email: customerEmail,
          booking_id: latestMsg.booking_id,
          booking_reference: bookingReference,
          last_message: latestMsg.message,
          last_message_time: latestMsg.created_at,
          unread_count: unreadCount,
        });
      }

      // Sort by last message time
      conversationList.sort((a, b) => 
        new Date(b.last_message_time).getTime() - new Date(a.last_message_time).getTime()
      );

      setConversations(conversationList);
    } catch (error) {
      console.error("Error fetching conversations:", error);
    } finally {
      setLoading(false);
    }
  };

  const subscribeToMessages = () => {
    const channel = supabase
      .channel("business_messages_realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "business_messages",
          filter: `business_id=eq.${profile.id}`
        },
        (payload) => {
          const newMsg = payload.new as Message;
          
          // If it's for the current conversation, add to messages
          if (selectedConversation && newMsg.conversation_id === selectedConversation.id) {
            setMessages((prev) => [...prev, newMsg]);
            // Mark as read if from customer
            if (newMsg.sender_type === "customer") {
              markMessageAsRead(newMsg.id);
            }
          }
          
          // Update conversation list
          fetchConversations();
          
          // Show toast for new customer messages
          if (newMsg.sender_type === "customer") {
            toast({
              title: "New Message",
              description: newMsg.message.substring(0, 50) + (newMsg.message.length > 50 ? "..." : ""),
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const selectConversation = async (conversation: Conversation) => {
    setSelectedConversation(conversation);
    setMessagesLoading(true);
    setSearchParams({ conversation: conversation.id });

    try {
      const { data, error } = await supabase
        .from("business_messages")
        .select("*")
        .eq("conversation_id", conversation.id)
        .order("created_at", { ascending: true });

      if (error) throw error;
      setMessages(data || []);

      // Mark unread customer messages as read
      const unreadIds = data?.filter(m => m.sender_type === "customer" && !m.is_read).map(m => m.id) || [];
      if (unreadIds.length > 0) {
        await supabase
          .from("business_messages")
          .update({ is_read: true })
          .in("id", unreadIds);
        
        // Update local conversation unread count
        setConversations(prev => prev.map(c => 
          c.id === conversation.id ? { ...c, unread_count: 0 } : c
        ));
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
    } finally {
      setMessagesLoading(false);
      inputRef.current?.focus();
    }
  };

  const markMessageAsRead = async (messageId: string) => {
    await supabase
      .from("business_messages")
      .update({ is_read: true })
      .eq("id", messageId);
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || sending) return;

    setSending(true);
    try {
      const { error } = await supabase.from("business_messages").insert({
        conversation_id: selectedConversation.id,
        business_id: profile.id,
        customer_id: selectedConversation.customer_id,
        booking_id: selectedConversation.booking_id,
        sender_type: "business",
        message: newMessage.trim(),
      });

      if (error) throw error;
      setNewMessage("");
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const filteredConversations = conversations.filter((conv) => {
    const matchesSearch = conv.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.customer_email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterTab === "all" || (filterTab === "unread" && conv.unread_count > 0);
    return matchesSearch && matchesFilter;
  });

  const totalUnread = conversations.reduce((acc, c) => acc + c.unread_count, 0);

  return (
    <div className="h-[calc(100vh-8rem)]">
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-display font-bold">Messages</h1>
            <p className="text-muted-foreground">
              {totalUnread > 0 ? `${totalUnread} unread message${totalUnread > 1 ? 's' : ''}` : 'All caught up!'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
            <span className="text-sm text-muted-foreground">Real-time</span>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex gap-4 min-h-0">
          {/* Conversation List */}
          <Card className={cn(
            "flex flex-col transition-all duration-300",
            selectedConversation ? "hidden md:flex w-80" : "w-full md:w-80"
          )}>
            <CardHeader className="pb-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Tabs value={filterTab} onValueChange={setFilterTab} className="mt-3">
                <TabsList className="w-full">
                  <TabsTrigger value="all" className="flex-1">All</TabsTrigger>
                  <TabsTrigger value="unread" className="flex-1">
                    Unread {totalUnread > 0 && <Badge variant="secondary" className="ml-1">{totalUnread}</Badge>}
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent className="flex-1 p-0 overflow-hidden">
              <ScrollArea className="h-full">
                {loading ? (
                  <div className="p-8 text-center">
                    <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
                  </div>
                ) : filteredConversations.length === 0 ? (
                  <div className="p-8 text-center">
                    <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground/50" />
                    <p className="mt-4 text-muted-foreground">No conversations yet</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Start a conversation from a booking
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {filteredConversations.map((conv) => (
                      <motion.button
                        key={conv.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        onClick={() => selectConversation(conv)}
                        className={cn(
                          "w-full p-4 text-left hover:bg-muted/50 transition-colors",
                          selectedConversation?.id === conv.id && "bg-muted"
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarFallback className="bg-primary/10 text-primary">
                              {conv.customer_name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className="font-medium truncate">{conv.customer_name}</p>
                              <span className="text-xs text-muted-foreground">
                                {formatDistanceToNow(new Date(conv.last_message_time), { addSuffix: true })}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground truncate mt-0.5">
                              {conv.last_message}
                            </p>
                            {conv.booking_reference && (
                              <Badge variant="outline" className="mt-1 text-xs">
                                {conv.booking_reference}
                              </Badge>
                            )}
                          </div>
                          {conv.unread_count > 0 && (
                            <Badge className="bg-primary text-primary-foreground">
                              {conv.unread_count}
                            </Badge>
                          )}
                        </div>
                      </motion.button>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Message Thread */}
          <Card className={cn(
            "flex-1 flex flex-col min-w-0",
            !selectedConversation && "hidden md:flex"
          )}>
            {selectedConversation ? (
              <>
                {/* Thread Header */}
                <CardHeader className="border-b">
                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="md:hidden"
                      onClick={() => {
                        setSelectedConversation(null);
                        setSearchParams({});
                      }}
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {selectedConversation.customer_name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold">{selectedConversation.customer_name}</p>
                      <p className="text-sm text-muted-foreground truncate">
                        {selectedConversation.customer_email}
                      </p>
                    </div>
                    {selectedConversation.booking_reference && (
                      <Badge variant="outline">
                        {selectedConversation.booking_reference}
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                {/* Messages */}
                <CardContent className="flex-1 p-0 overflow-hidden">
                  <ScrollArea className="h-full p-4">
                    {messagesLoading ? (
                      <div className="flex items-center justify-center h-full">
                        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-center">
                        <MessageSquare className="w-12 h-12 text-muted-foreground/50" />
                        <p className="mt-4 text-muted-foreground">No messages yet</p>
                        <p className="text-sm text-muted-foreground">Send a message to start the conversation</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <AnimatePresence>
                          {messages.map((msg, index) => {
                            const isBusinessMessage = msg.sender_type === "business";
                            const showTimestamp = index === 0 || 
                              new Date(msg.created_at).getTime() - new Date(messages[index - 1].created_at).getTime() > 300000;
                            
                            return (
                              <motion.div
                                key={msg.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                className="space-y-1"
                              >
                                {showTimestamp && (
                                  <p className="text-xs text-center text-muted-foreground py-2">
                                    {format(new Date(msg.created_at), "MMM d, h:mm a")}
                                  </p>
                                )}
                                <div className={cn(
                                  "flex",
                                  isBusinessMessage ? "justify-end" : "justify-start"
                                )}>
                                  <div className={cn(
                                    "max-w-[70%] rounded-2xl px-4 py-2",
                                    isBusinessMessage 
                                      ? "bg-primary text-primary-foreground rounded-br-md" 
                                      : "bg-muted rounded-bl-md"
                                  )}>
                                    <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                                    <div className={cn(
                                      "flex items-center justify-end gap-1 mt-1",
                                      isBusinessMessage ? "text-primary-foreground/70" : "text-muted-foreground"
                                    )}>
                                      <span className="text-[10px]">
                                        {format(new Date(msg.created_at), "h:mm a")}
                                      </span>
                                      {isBusinessMessage && msg.is_read && (
                                        <CheckCheck className="w-3 h-3" />
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                        </AnimatePresence>
                        <div ref={messagesEndRef} />
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>

                {/* Message Input */}
                <div className="p-4 border-t">
                  <div className="flex gap-2">
                    <Input
                      ref={inputRef}
                      placeholder="Type a message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      disabled={sending}
                      className="flex-1"
                    />
                    <Button 
                      onClick={sendMessage} 
                      disabled={!newMessage.trim() || sending}
                      size="icon"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-8">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                  <MessageSquare className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold">Select a conversation</h3>
                <p className="text-muted-foreground mt-1">
                  Choose a conversation from the list to view messages
                </p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
