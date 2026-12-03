import { createContext, ReactNode, useContext, useState } from 'react';

type OrganizationContextType = {
    selectedOrganizationId: number | null;
    setSelectedOrganizationId: (id: number | null) => void;
    selectedOrganizationName: string | null;
    setSelectedOrganizationName: (name: string | null) => void;
    selectedOrganizationUserRole: string | null;
    setSelectedOrganizationUserRole: (role: string | null) => void;
}

const OrganizationContext = createContext<OrganizationContextType | undefined>(undefined);

export function OrganizationProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [selectedOrganizationId, setSelectedOrganizationId] = useState<number | null>(null);
    const [selectedOrganizationName, setSelectedOrganizationName] = useState<string | null>(null);

    const [selectedOrganizationUserRole, setSelectedOrganizationUserRole] = useState<string | null>(null);

    return (
        <OrganizationContext.Provider
            value={{
                selectedOrganizationId,
                setSelectedOrganizationId,
                selectedOrganizationName,
                setSelectedOrganizationName,
                selectedOrganizationUserRole,
                setSelectedOrganizationUserRole
            }}
        >
            {children}
        </OrganizationContext.Provider>
    );
}

export function useOrganization() {
    const context = useContext(OrganizationContext);

    if(!context) {
        throw new Error(
            'useOrganization must be used with an OrganizationProvider'
        );
    }

    return context;
}