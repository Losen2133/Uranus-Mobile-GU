import useAppToast from "@/components/AppToast";
import { Box } from "@/components/ui/box";
import { Button, ButtonText } from "@/components/ui/button";
import { Center } from "@/components/ui/center";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import type { MobileNotification } from "@/interfaces/interfaces";
import {
    getNotifications,
    markNotificationRead,
    respondToOrganizationInvitation,
} from "@/utils/apiFetch";
import { NOTIFICATION_RECEIVED_EVENT } from "@/utils/notificationEvents";
import { formatDateTime } from "@/utils/stringUtils";
import { useFocusEffect } from "expo-router";
import { Bell } from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import {
    ActivityIndicator,
    DeviceEventEmitter,
    FlatList,
    Pressable,
    RefreshControl,
} from "react-native";

type InvitationDecision = "accept" | "decline";

function NotificationCard({
    notification,
    onPress,
    onDecision,
    activeDecision,
    isDecisionInProgress,
}: {
    notification: MobileNotification;
    onPress: () => void;
    onDecision: (decision: InvitationDecision) => void;
    activeDecision: InvitationDecision | null;
    isDecisionInProgress: boolean;
}) {
    const isInvitation =
        notification.data.type === "member" &&
        notification.data.action === "invite";
    const canRespond =
        isInvitation &&
        notification.data.invitation_status === "pending" &&
        Boolean(
            notification.data.invitation_id &&
                notification.data.organization_id
        );

    return (
        <Box
            className={`mb-3 rounded-xl border p-4 ${
                notification.read_at
                    ? "border-border bg-card"
                    : "border-primary-500 bg-primary-500/10"
            }`}
        >
            <Pressable
                accessibilityRole={notification.read_at ? undefined : "button"}
                disabled={Boolean(notification.read_at)}
                onPress={onPress}
            >
                <HStack className="items-center justify-between gap-3">
                    <Text className="flex-1 font-semibold text-foreground">
                        {notification.data.title || "Notification"}
                    </Text>
                    {!notification.read_at && (
                        <Text className="text-xs font-semibold text-primary-500">
                            Unread
                        </Text>
                    )}
                </HStack>
                <Text className="mt-2 leading-5 text-foreground">
                    {notification.data.message || ""}
                </Text>
                {isInvitation && notification.data.invitation_status && (
                    <Text className="mt-2 text-xs capitalize text-muted-foreground">
                        Invitation {notification.data.invitation_status}
                    </Text>
                )}
                <Text className="mt-2 text-xs text-muted-foreground">
                    {formatDateTime(notification.created_at) || "Unknown date"}
                </Text>
                {!notification.read_at && (
                    <Text className="mt-2 text-xs text-muted-foreground">
                        Tap to mark as read
                    </Text>
                )}
            </Pressable>
            {canRespond && (
                <HStack className="mt-3 gap-3">
                    <Button
                        disabled={isDecisionInProgress}
                        onPress={() => onDecision("accept")}
                        size="sm"
                    >
                        <ButtonText>
                            {activeDecision === "accept"
                                ? "Accepting..."
                                : "Accept"}
                        </ButtonText>
                    </Button>
                    <Button
                        disabled={isDecisionInProgress}
                        onPress={() => onDecision("decline")}
                        size="sm"
                        variant="destructive"
                    >
                        <ButtonText>
                            {activeDecision === "decline"
                                ? "Declining..."
                                : "Deny"}
                        </ButtonText>
                    </Button>
                </HStack>
            )}
        </Box>
    );
}

export default function NotificationsScreen() {
    const { showToast } = useAppToast();
    const [notifications, setNotifications] = useState<MobileNotification[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const requestVersion = useRef(0);
    const decisionInProgressRef = useRef(false);
    const [decisionInProgress, setDecisionInProgress] = useState<{
        notificationId: string;
        decision: InvitationDecision;
    } | null>(null);

    const fetchNotifications = useCallback(async (isRefresh = false) => {
        const currentRequest = ++requestVersion.current;
        setLoadFailed(false);

        if (isRefresh) {
            setRefreshing(true);
        } else {
            setNotifications([]);
            setLoading(true);
            setRefreshing(false);
        }

        try {
            const page = await getNotifications();

            if (requestVersion.current !== currentRequest) {
                return;
            }

            setNotifications(page.data);
        } catch (error) {
            console.error("Failed to load notifications:", error);

            if (requestVersion.current === currentRequest) {
                setLoadFailed(true);
            }
        } finally {
            if (requestVersion.current === currentRequest) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            const subscription = DeviceEventEmitter.addListener(
                NOTIFICATION_RECEIVED_EVENT,
                () => {
                    void fetchNotifications(true);
                }
            );
            void fetchNotifications();

            return () => {
                subscription.remove();
                requestVersion.current += 1;
            };
        }, [fetchNotifications])
    );

    const handleNotificationPress = useCallback(
        async (notification: MobileNotification) => {
            if (notification.read_at) {
                return;
            }

            try {
                await markNotificationRead(notification.id);
                setNotifications((currentNotifications) =>
                    currentNotifications.map((currentNotification) =>
                        currentNotification.id === notification.id
                            ? {
                                  ...currentNotification,
                                  read_at: new Date().toISOString(),
                              }
                            : currentNotification
                    )
                );
            } catch (error) {
                console.error("Failed to mark notification as read:", error);
                showToast({
                    action: "error",
                    title: "Could not update notification",
                    description: "Please try again.",
                });
            }
        },
        [showToast]
    );

    const handleInvitationDecision = useCallback(
        async (
            notification: MobileNotification,
            decision: InvitationDecision
        ) => {
            const invitationId = notification.data.invitation_id;
            const organizationId = notification.data.organization_id;

            if (!invitationId || !organizationId) {
                showToast({
                    action: "error",
                    title: "Invitation unavailable",
                    description:
                        "This invitation is missing required information.",
                });
                return;
            }

            if (decisionInProgressRef.current) {
                return;
            }

            decisionInProgressRef.current = true;
            setDecisionInProgress({ notificationId: notification.id, decision });

            try {
                const status = await respondToOrganizationInvitation(
                    organizationId,
                    invitationId,
                    decision
                );

                setNotifications((currentNotifications) =>
                    currentNotifications.map((currentNotification) =>
                        currentNotification.id === notification.id
                            ? {
                                  ...currentNotification,
                                  data: {
                                      ...currentNotification.data,
                                      invitation_status: status,
                                  },
                              }
                            : currentNotification
                    )
                );

                try {
                    await markNotificationRead(notification.id);
                    setNotifications((currentNotifications) =>
                        currentNotifications.map((currentNotification) =>
                            currentNotification.id === notification.id
                                ? {
                                      ...currentNotification,
                                      read_at: new Date().toISOString(),
                                  }
                                : currentNotification
                        )
                    );
                } catch (error) {
                    console.error(
                        "Invitation response saved, but notification could not be marked as read:",
                        error
                    );
                    showToast({
                        action: "warning",
                        title: "Invitation response saved",
                        description:
                            "The invitation was handled, but the notification could not be marked as read. Refresh to update it.",
                    });
                    return;
                }

                showToast({
                    action: "success",
                    title:
                        decision === "accept"
                            ? "Invitation accepted"
                            : "Invitation denied",
                    description:
                        decision === "accept"
                            ? "You have joined the organization."
                            : "You declined the organization invitation.",
                });
            } catch (error) {
                console.error("Failed to respond to invitation:", error);
                showToast({
                    action: "error",
                    title: "Could not respond to invitation",
                    description:
                        error instanceof Error
                            ? error.message
                            : "Please try again.",
                });
                void fetchNotifications(true);
            } finally {
                decisionInProgressRef.current = false;
                setDecisionInProgress(null);
            }
        },
        [fetchNotifications, showToast]
    );

    return (
        <VStack className="flex-1 px-4 pt-3" space="md">
            <HStack className="items-center justify-between">
                <Heading className="text-lg font-bold text-foreground">
                    Notifications
                </Heading>
            </HStack>

            {loading && notifications.length === 0 ? (
                <Center className="flex-1">
                    <ActivityIndicator />
                </Center>
            ) : loadFailed && notifications.length === 0 ? (
                <Center className="flex-1 gap-3">
                    <Text className="text-center text-foreground">
                        Notifications could not be loaded.
                    </Text>
                    <Button
                        onPress={() => void fetchNotifications()}
                        variant="outline"
                    >
                        <ButtonText>Try again</ButtonText>
                    </Button>
                </Center>
            ) : (
                <FlatList
                    className="flex-1"
                    contentContainerStyle={{
                        flexGrow: 1,
                        paddingBottom: 96,
                    }}
                    data={notifications}
                    keyExtractor={(notification) => notification.id}
                    renderItem={({ item }) => (
                        <NotificationCard
                            notification={item}
                            onPress={() => void handleNotificationPress(item)}
                            onDecision={(decision) =>
                                void handleInvitationDecision(item, decision)
                            }
                            activeDecision={
                                decisionInProgress?.notificationId === item.id
                                    ? decisionInProgress.decision
                                    : null
                            }
                            isDecisionInProgress={
                                decisionInProgress !== null
                            }
                        />
                    )}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => void fetchNotifications(true)}
                        />
                    }
                    ListHeaderComponent={
                        loadFailed ? (
                            <Box className="mb-3 rounded-xl border border-error-500 p-4">
                                <Text className="mb-2 text-foreground">
                                    Could not refresh notifications.
                                </Text>
                                <Button
                                    onPress={() => void fetchNotifications(true)}
                                    variant="outline"
                                >
                                    <ButtonText>Try again</ButtonText>
                                </Button>
                            </Box>
                        ) : null
                    }
                    ListEmptyComponent={
                        <Center className="flex-1 px-4">
                            <VStack className="items-center gap-3">
                                <Bell color="gray" size={28} />
                                <Text className="text-center text-muted-foreground">
                                    You do not have any notifications yet.
                                </Text>
                            </VStack>
                        </Center>
                    }
                />
            )}
        </VStack>
    );
}
