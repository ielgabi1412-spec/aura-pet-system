import React from 'react';
import {
  LayoutDashboard,
  Users,
  Calendar,
  Settings,
  DollarSign,
  Plus,
  Edit,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  FileDown,
  UserPlus,
  Users as GroupIcon,
  ClipboardList as LucideClipboardList,
  BarChart2,
  Check,
  ClipboardCheck,
  Flag,
  Info,
  LogOut,
  User as UserLucide,
  Bell,
  HelpCircle,
  FileText,
  Link,
  Eye,
  EyeOff,
  Upload,
  Mail,
  Phone,
  Lock,
  Clock,
  SlidersHorizontal,
  Briefcase,
  Plane,
  Wallet,
  MapPin,
  Timer,
  Route,
  Trash,
  Folder as FolderIconLucide,
  FolderPlus,
  Folders,
  FolderOpen as FolderOpenIconLucide,
  ChevronDown as ChevronDownIconLucide,
  Copy as CopyIconLucide,
  Search,
} from 'lucide-react';

interface IconProps {
  className?: string;
}

const iconBaseClasses = "inline-block";

export const DashboardIcon: React.FC<IconProps> = ({ className }) => <LayoutDashboard className={`${iconBaseClasses} ${className}`} />;
export const ClientsIcon: React.FC<IconProps> = ({ className }) => <Users className={`${iconBaseClasses} ${className}`} />;
export const CalendarIcon: React.FC<IconProps> = ({ className }) => <Calendar className={`${iconBaseClasses} ${className}`} />;
export const AdminIcon: React.FC<IconProps> = ({ className }) => <Settings className={`${iconBaseClasses} ${className}`} />;
export const RevenueIcon: React.FC<IconProps> = ({ className }) => <DollarSign className={`${iconBaseClasses} ${className}`} />;
export const PlusIcon: React.FC<IconProps> = ({ className }) => <Plus className={`${iconBaseClasses} ${className}`} />;
export const EditIcon: React.FC<IconProps> = ({ className }) => <Edit className={`${iconBaseClasses} ${className}`} />;
export const DeleteIcon: React.FC<IconProps> = ({ className }) => <Trash2 className={`${iconBaseClasses} ${className}`} />;
export const CloseIcon: React.FC<IconProps> = ({ className }) => <X className={`${iconBaseClasses} ${className}`} />;
export const ChevronLeftIcon: React.FC<IconProps> = ({ className }) => <ChevronLeft className={`${iconBaseClasses} ${className}`} />;
export const ChevronRightIcon: React.FC<IconProps> = ({ className }) => <ChevronRight className={`${iconBaseClasses} ${className}`} />;
export const MoreVerticalIcon: React.FC<IconProps> = ({ className }) => <MoreVertical className={`${iconBaseClasses} ${className}`} />;
export const ExportIcon: React.FC<IconProps> = ({ className }) => <FileDown className={`${iconBaseClasses} ${className}`} />;
export const UploadIcon: React.FC<IconProps> = ({ className }) => <Upload className={`${iconBaseClasses} ${className}`} />;
export const NewClientIcon: React.FC<IconProps> = ({ className }) => <UserPlus className={`${iconBaseClasses} ${className}`} />;
export const GroupIconComponent: React.FC<IconProps> = ({ className }) => <GroupIcon className={`${iconBaseClasses} ${className}`} />;
export const PlanIcon: React.FC<IconProps> = ({ className }) => <LucideClipboardList className={`${iconBaseClasses} ${className}`} />;
export const ReportsIcon: React.FC<IconProps> = ({ className }) => <BarChart2 className={`${iconBaseClasses} ${className}`} />;
export const CheckIcon: React.FC<IconProps> = ({ className }) => <Check className={`${iconBaseClasses} ${className}`} />;
export const ClipboardList: React.FC<IconProps> = ({ className }) => <LucideClipboardList className={`${iconBaseClasses} ${className}`} />;
export const ClipboardCheckIcon: React.FC<IconProps> = ({ className }) => <ClipboardCheck className={`${iconBaseClasses} ${className}`} />;
export const FlagIcon: React.FC<IconProps> = ({ className }) => <Flag className={`${iconBaseClasses} ${className}`} />;
export const InfoIcon: React.FC<IconProps> = ({ className }) => <Info className={`${iconBaseClasses} ${className}`} />;
export const LogOutIcon: React.FC<IconProps> = ({ className }) => <LogOut className={`${iconBaseClasses} ${className}`} />;
export const UserIcon: React.FC<IconProps> = ({ className }) => <UserLucide className={`${iconBaseClasses} ${className}`} />;
export const BellIcon: React.FC<IconProps> = ({ className }) => <Bell className={`${iconBaseClasses} ${className}`} />;
export const HelpIcon: React.FC<IconProps> = ({ className }) => <HelpCircle className={`${iconBaseClasses} ${className}`} />;
export const DocumentIcon: React.FC<IconProps> = ({ className }) => <FileText className={`${iconBaseClasses} ${className}`} />;
export const LinkIcon: React.FC<IconProps> = ({ className }) => <Link className={`${iconBaseClasses} ${className}`} />;
export const EyeIcon: React.FC<IconProps> = ({ className }) => <Eye className={`${iconBaseClasses} ${className}`} />;
export const EyeOffIcon: React.FC<IconProps> = ({ className }) => <EyeOff className={`${iconBaseClasses} ${className}`} />;
export const MailIcon: React.FC<IconProps> = ({ className }) => <Mail className={`${iconBaseClasses} ${className}`} />;
export const PhoneIcon: React.FC<IconProps> = ({ className }) => <Phone className={`${iconBaseClasses} ${className}`} />;
export const LockIcon: React.FC<IconProps> = ({ className }) => <Lock className={`${iconBaseClasses} ${className}`} />;
export const ClockIcon: React.FC<IconProps> = ({ className }) => <Clock className={`${iconBaseClasses} ${className}`} />;
export const PreferencesIcon: React.FC<IconProps> = ({ className }) => <SlidersHorizontal className={`${iconBaseClasses} ${className}`} />;
export const BusinessIcon: React.FC<IconProps> = ({ className }) => <Briefcase className={`${iconBaseClasses} ${className}`} />;
export const PlaneIcon: React.FC<IconProps> = ({ className }) => <Plane className={`${iconBaseClasses} ${className}`} />;
export const WalletIcon: React.FC<IconProps> = ({ className }) => <Wallet className={`${iconBaseClasses} ${className}`} />;
export const MapPinIcon: React.FC<IconProps> = ({ className }) => <MapPin className={`${iconBaseClasses} ${className}`} />;
export const TimerIcon: React.FC<IconProps> = ({ className }) => <Timer className={`${iconBaseClasses} ${className}`} />;
export const RouteIcon: React.FC<IconProps> = ({ className }) => <Route className={`${iconBaseClasses} ${className}`} />;
export const TrashIcon: React.FC<IconProps> = ({ className }) => <Trash className={`${iconBaseClasses} ${className}`} />;
export const FolderIcon: React.FC<IconProps> = ({ className }) => <FolderIconLucide className={`${iconBaseClasses} ${className}`} />;
export const FolderPlusIcon: React.FC<IconProps> = ({ className }) => <FolderPlus className={`${iconBaseClasses} ${className}`} />;
export const FoldersIcon: React.FC<IconProps> = ({ className }) => <Folders className={`${iconBaseClasses} ${className}`} />;
export const FolderOpenIcon: React.FC<IconProps> = ({ className }) => <FolderOpenIconLucide className={`${iconBaseClasses} ${className}`} />;
export const ChevronDownIcon: React.FC<IconProps> = ({ className }) => <ChevronDownIconLucide className={`${iconBaseClasses} ${className}`} />;
export const CopyIcon: React.FC<IconProps> = ({ className }) => <CopyIconLucide className={`${iconBaseClasses} ${className}`} />;
export const SearchIcon: React.FC<IconProps> = ({ className }) => <Search className={`${iconBaseClasses} ${className}`} />;

export const WhatsAppIcon: React.FC<IconProps> = ({ className }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="currentColor"
        className={`${iconBaseClasses} ${className}`}
    >
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.008-.57-.008-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
    </svg>
);