import { useState, useEffect } from 'react';
import ClientLayout from './components/ClientLayout';
import { ClientMainDashboard } from './components/ClientMainDashboard';
import { ClientHoy } from './components/ClientHoy';
import { ClientProgress } from './components/ClientProgress';
import { ClientProfile } from './components/ClientProfile';
import ClientMembership from './components/ClientMembership';
import ClientSettings from './components/ClientSettings';
import { api } from '../../api';

// Interfaces
interface User {
    _id: string;
    name: string;
    email: string;
    role: string;
    currentMembership?: string | { _id: string; name: string; isDefault?: boolean; isTrial?: boolean };
    membershipExpiresAt?: string;
    membershipAssignedAt?: string;
    profilePhoto?: string;
    createdAt: string;
    weight?: number;
    exerciseTime?: string;
}

interface CurrentMembershipInfo {
    membership: {
        _id: string;
        name: string;
        description: string;
        price: number;
        durationDays: number;
        isTrial: boolean;
        routine: string;
        status: string;
    } | null;
    expiresAt: string | null;
    assignedAt: string | null;
    isActive: boolean;
    daysRemaining: number;
    isExpired: boolean;
}

// Interface para props comunes
interface CommonComponentProps {
    user: User;
    membership: string;
    currentMembershipInfo: CurrentMembershipInfo | null;
}

export function ClienteDashboard() {
    const [activeView, setActiveView] = useState<'dashboard' | 'hoy' | 'membresias' | 'progreso' | 'perfil' | 'ajustes'>('dashboard');
    const [user, setUser] = useState<User | null>(null);
    const [currentMembership, setCurrentMembership] = useState<CurrentMembershipInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadUserData = async () => {
            try {
                setLoading(true);
                setError(null);

                const userData = localStorage.getItem('user');
                if (!userData) {
                    throw new Error('No se encontraron datos de usuario');
                }

                const parsedUser: User = JSON.parse(userData);
                setUser(parsedUser);

                try {
                    const membershipResponse = await api.get('/memberships/my/current');
                    if (membershipResponse.data.success) {
                        setCurrentMembership(membershipResponse.data.data);
                        
                        const updatedUser: User = {
                            ...parsedUser,
                            currentMembership: membershipResponse.data.data.membership?._id,
                            membershipExpiresAt: membershipResponse.data.data.expiresAt,
                            membershipAssignedAt: membershipResponse.data.data.assignedAt
                        };
                        
                        localStorage.setItem('user', JSON.stringify(updatedUser));
                        setUser(updatedUser);
                    }
                } catch (membershipError: any) {
                    console.log('⚠️ No se pudo cargar información de membresía:', membershipError.message);
                }

            } catch (error: any) {
                console.error('❌ Error cargando datos del usuario:', error);
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        loadUserData();
    }, []);

    const getDisplayMembership = (): string => {
        if (currentMembership?.membership) {
            return currentMembership.membership.name;
        }
        if (user?.currentMembership) {
            if (typeof user.currentMembership === 'string') {
                return user.currentMembership;
            } else if (user.currentMembership && typeof user.currentMembership === 'object') {
                return user.currentMembership.name || "Cargando...";
            }
        }
        return "Semilla";
    };

    const getMembershipStatus = (): string => {
        if (currentMembership) {
            return currentMembership.isActive ? 'Activa' : 'Inactiva';
        }
        return 'Sin información';
    };

    const handleNavigate = (view: "dashboard" | "hoy" | "membresias" | "progreso" | "perfil" | "ajustes") => {
        setActiveView(view);
    };

    const logout = () => {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        localStorage.removeItem("userRole");
        window.location.href = "/";
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center text-amber-500">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500 mx-auto mb-4"></div>
                    <p>Cargando información del usuario...</p>
                </div>
            </div>
        );
    }

    if (error || !user) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <div className="text-center max-w-md p-6 bg-gray-900 rounded-lg border border-amber-900/30">
                    <h2 className="text-xl font-bold text-red-400 mb-4">
                        {error || 'Error cargando datos del usuario'}
                    </h2>
                    
                    <div className="text-left bg-amber-900/10 p-4 rounded mb-4 border border-amber-800/30">
                        <p className="text-sm text-amber-300 mb-2">Información de debug:</p>
                        <p className="text-sm">Token: {localStorage.getItem('token') ? '✅ Presente' : '❌ Ausente'}</p>
                        <p className="text-sm">User Role: {localStorage.getItem('userRole') || 'No encontrado'}</p>
                        <p className="text-sm">User Data: {localStorage.getItem('user') ? '✅ Presente' : '❌ Ausente'}</p>
                    </div>
                    
                    <div className="space-y-3">
                        <button 
                            onClick={() => window.location.href = '/login'}
                            className="w-full bg-gradient-to-r from-amber-600 to-orange-600 text-white px-6 py-3 rounded-lg font-bold hover:from-amber-700 hover:to-orange-700 transition-colors"
                        >
                            Volver al Login
                        </button>
                        <button 
                            onClick={() => window.location.reload()}
                            className="w-full border border-amber-700 text-amber-200 px-6 py-3 rounded-lg font-bold hover:bg-amber-900/20 transition-colors"
                        >
                            Reintentar
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const renderActiveView = () => {
        // ✅ CORREGIDO: Props por separado, no objeto combinado
        const commonProps: CommonComponentProps = {
            user: user,
            membership: getDisplayMembership(),
            currentMembershipInfo: currentMembership
        };

        switch(activeView) {
            case 'dashboard':
                return (
                    <ClientMainDashboard 
                        userName={user.name} 
                        userMembership={getDisplayMembership()}
                        membershipStatus={getMembershipStatus()}
                        daysRemaining={currentMembership?.daysRemaining || 0}
                        isActive={currentMembership?.isActive || false}
                        onNavigate={handleNavigate}
                    />
                );
            case 'hoy':
                return <ClientHoy {...commonProps} />;
            case 'membresias':
                return <ClientMembership {...commonProps} />;
            case 'progreso':
                return <ClientProgress {...commonProps} />;
            case 'perfil':
                return <ClientProfile {...commonProps} />;
            case 'ajustes':
                return <ClientSettings />;
            default:
                return (
                    <ClientMainDashboard 
                        userName={user.name} 
                        userMembership={getDisplayMembership()}
                        membershipStatus={getMembershipStatus()}
                        daysRemaining={currentMembership?.daysRemaining || 0}
                        isActive={currentMembership?.isActive || false}
                        onNavigate={handleNavigate}
                    />
                );
        }
    };

    return (
        <ClientLayout
            user={{
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                membership: getDisplayMembership(),
                profilePhoto: user.profilePhoto
            }}
            activeView={activeView}
            onViewChange={setActiveView}
            onLogout={logout}
            membershipInfo={currentMembership}
        >
            {renderActiveView()}
        </ClientLayout>
    );
}