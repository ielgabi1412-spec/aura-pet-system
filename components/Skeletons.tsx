import React from 'react';
import { RevenueIcon, ClientsIcon, CalendarIcon, ReportsIcon } from './icons';

const SkeletonBlock: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`rounded-lg bg-slate-700 animate-shimmer ${className}`} />
);

const StatCardSkeleton: React.FC<{ icon: React.ReactNode }> = ({ icon }) => (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 flex items-center space-x-6">
        <div className="bg-gray-900 p-4 rounded-full text-gray-600">
            {icon}
        </div>
        <div className="flex-1 space-y-2">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-8 w-32" />
            <SkeletonBlock className="h-3 w-40" />
        </div>
    </div>
);

const ActivityItemSkeleton: React.FC = () => (
    <div className="flex justify-between items-center p-3 bg-gray-900 rounded-lg">
        <div className="flex-1 space-y-2">
            <SkeletonBlock className="h-5 w-3/4" />
            <SkeletonBlock className="h-4 w-1/2" />
        </div>
        <SkeletonBlock className="h-6 w-20 rounded-full" />
    </div>
);

export const DashboardSkeleton: React.FC = () => (
    <div className="space-y-8 animate-fade-in">
        <SkeletonBlock className="h-9 w-64" />
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <StatCardSkeleton icon={<RevenueIcon className="w-8 h-8"/>} />
            <StatCardSkeleton icon={<ClientsIcon className="w-8 h-8"/>} />
            <StatCardSkeleton icon={<CalendarIcon className="w-8 h-8"/>} />
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
                <SkeletonBlock className="h-6 w-48 mb-4" />
                <div className="space-y-4">
                    <ActivityItemSkeleton />
                    <ActivityItemSkeleton />
                    <ActivityItemSkeleton />
                    <ActivityItemSkeleton />
                </div>
            </div>
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
                <SkeletonBlock className="h-6 w-32 mb-4" />
                <SkeletonBlock className="h-5 w-full mb-6" />
                <div className="space-y-4">
                    <SkeletonBlock className="h-12 w-full rounded-lg" />
                    <SkeletonBlock className="h-12 w-full rounded-lg" />
                </div>
            </div>
        </div>
    </div>
);