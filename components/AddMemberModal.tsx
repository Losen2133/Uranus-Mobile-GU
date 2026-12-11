import { useOrganization } from "@/hooks/useOrganization";
import { OrganizationMember, Role } from "@/interfaces/interfaces";
import { capitalize } from "@/utils/stringUtils";
import FieldError from "./FieldError";
import { validateEmailAddress } from "@/utils/validation";
import { Picker } from "@react-native-picker/picker";
import { useEffect, useState } from "react";
import { AlertDialog, AlertDialogBackdrop, AlertDialogBody, AlertDialogContent, AlertDialogFooter, AlertDialogHeader } from "./ui/alert-dialog";
import { Box } from "./ui/box";
import { Button, ButtonText } from "./ui/button";
import { FormControl, FormControlLabel, FormControlLabelText } from "./ui/form-control";
import { Heading } from "./ui/heading";
import { CloseIcon, Icon } from "./ui/icon";
import { Input, InputField } from "./ui/input";
import { Modal, ModalBackdrop, ModalBody, ModalCloseButton, ModalContent, ModalFooter, ModalHeader } from "./ui/modal";
import { Text } from "./ui/text";
import { VStack } from "./ui/vstack";

type AddMemberModalProps = {
    isOpen: boolean;
    onClose: () => void;
    roleList: Role[];
    user: OrganizationMember | undefined;
    onInvitationSent: (
        email: string,
        role: string
    ) => void | Promise<void>;
}

export default function AddMemberModal({
    isOpen,
    onClose,
    roleList,
    user,
    onInvitationSent
}: AddMemberModalProps) {
    const availableRoles = roleList.filter((role) => {
        if (!user) return role.name !== "owner";
        if (user.role_id === 1) return role.name !== "owner";
        if (user.role_id === 2) {
            return role.name === "maintenance" || role.name === "observer";
        }
        return false;
    });
    const { selectedOrganizationId } = useOrganization();
    const [email, setEmail] = useState('');
    const [hasSubmitted, setHasSubmitted] = useState(false);
    const [submitError, setSubmitError] = useState<string>();
    const [sendingInvitation, setSendingInvitation] = useState(false);
    const [selectedRole, setSelectedRole] = useState<number | undefined>(
        roleList[0]?.id
    );
    const [confirmInvitationVisible, setConfirmInvitationVisible] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        if (availableRoles.length > 0) {
            setSelectedRole(availableRoles[0].id);
        }

        setEmail('');
        setHasSubmitted(false);
        setSubmitError(undefined);
    }, [isOpen]);

    const emailError = submitError ?? (hasSubmitted ? validateEmailAddress(email) : undefined);
    const roleError = hasSubmitted && availableRoles.length === 0
        ? "No roles are available for this account."
        : hasSubmitted && !availableRoles.some((role) => role.id === selectedRole)
            ? "Select a role."
            : undefined;

    const handleAdd = () => {
        setHasSubmitted(true);

        if (
            validateEmailAddress(email) ||
            !availableRoles.some((role) => role.id === selectedRole) ||
            !selectedOrganizationId
        ) {
            return;
        }

        setConfirmInvitationVisible(true);
    };

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
            >
                <ModalBackdrop />
                <ModalContent>
                    <ModalHeader>
                        <Heading size="lg">Invite Member</Heading>
                        <ModalCloseButton>
                            <Icon as={CloseIcon} />
                        </ModalCloseButton>
                    </ModalHeader>
                    <ModalBody>
                        <VStack space="md">
                            <FormControl
                                isInvalid={!!emailError}
                            >
                                <FormControlLabel>
                                    <FormControlLabelText>Email Address</FormControlLabelText>
                                </FormControlLabel>
                                <Input>
                                    <InputField 
                                        type='text'
                                        keyboardType='email-address'
                                        placeholder='Email Address'
                                        placeholderTextColor={'gray'}
                                        value={email}
                                        autoCapitalize="none"
                                        onChangeText={(value) => {
                                            setEmail(value);
                                            setSubmitError(undefined);
                                        }}
                                    />
                                </Input>
                                <FieldError message={emailError} />
                            </FormControl>
                            <FormControl isInvalid={!!roleError}>
                            <Box className="border border-outline-300 border-white rounded-md h-12 justify-center px-3">
                                {availableRoles.length > 0 && (
                                    <Picker
                                        selectedValue={selectedRole}
                                        onValueChange={(value) => {
                                            setSelectedRole(value);
                                            setSubmitError(undefined);
                                        }}
                                        dropdownIconColor="white"
                                        style={{
                                            color: "white",
                                            marginHorizontal: -10,
                                        }}
                                    >
                                        {availableRoles.map((role) => (
                                            <Picker.Item
                                                key={role.id}
                                                label={capitalize(role.name)}
                                                value={role.id}
                                            />
                                        ))}
                                    </Picker>
                                )}
                            </Box>
                            <FieldError message={roleError} />
                            </FormControl>
                        </VStack>
                    </ModalBody>
                    <ModalFooter>
                        <Button
                            variant="outline"
                            className="mr-3"
                            onPress={onClose}
                        >
                            <ButtonText>Cancel</ButtonText>
                        </Button>
                        <Button
                            onPress={handleAdd}
                            isDisabled={sendingInvitation}
                        >
                            <ButtonText>Send Invite</ButtonText>
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
            <AlertDialog
                isOpen={confirmInvitationVisible}
                onClose={() => setConfirmInvitationVisible(false)}
            >
                <AlertDialogBackdrop />
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <Heading className="text-foreground font-semibold text-lg">
                            Sending an invitation
                        </Heading>
                    </AlertDialogHeader>
                    <AlertDialogBody className="mt-3 mb-4">
                        <Text className="text-sm text-muted-foreground">
                            {email} will be invited to join this organization and must accept before becoming a member.
                        </Text>
                    </AlertDialogBody>
                    <AlertDialogFooter>
                        <Button variant="outline" onPress={() => setConfirmInvitationVisible(false)}>
                            <ButtonText>Cancel</ButtonText>
                        </Button>
                        <Button
                            onPress={async () => {
                                setSendingInvitation(true);
                                const role = availableRoles.find(
                                    role => role.id === selectedRole
                                );

                                if (!role || !selectedOrganizationId) {
                                    setSendingInvitation(false);
                                    setHasSubmitted(true);
                                    return;
                                }

                                try {
                                    await onInvitationSent(email.trim(), role.name);
                                    setConfirmInvitationVisible(false);
                                } catch (error) {
                                    setConfirmInvitationVisible(false);
                                    setSubmitError(
                                        error instanceof Error
                                            ? error.message
                                            : "Could not send this invitation. Please try again."
                                    );
                                } finally {
                                    setSendingInvitation(false);
                                }
                            }}
                            isDisabled={sendingInvitation}
                        >
                            <ButtonText>Send Invite</ButtonText>
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}