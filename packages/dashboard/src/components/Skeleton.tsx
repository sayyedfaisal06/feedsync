function SkeletonBox({ width, height, radius = 6 }: { width: string | number; height: number; radius?: number }) {
    return (
        <div style={{
            width,
            height,
            borderRadius: radius,
            background: 'linear-gradient(90deg, #f0f0f0 25%, #e8e8e8 50%, #f0f0f0 75%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 1.5s infinite',
        }} />
    );
}

export function StatCardSkeleton() {
    return (
        <div style={{
            background: '#fff',
            border: '1px solid #ebebeb',
            borderRadius: 12,
            padding: '16px 18px',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
        }}>
            <SkeletonBox width={60} height={10} />
            <SkeletonBox width={80} height={26} />
            <SkeletonBox width={50} height={10} />
        </div>
    );
}

export function EventRowSkeleton() {
    return (
        <div style={{
            display: 'grid',
            gridTemplateColumns: '148px 110px 1fr 64px',
            gap: 12,
            padding: '12px 18px',
            borderBottom: '1px solid #f5f5f5',
            alignItems: 'center',
        }}>
            <SkeletonBox width={100} height={20} />
            <SkeletonBox width={70} height={20} />
            <SkeletonBox width="80%" height={14} />
            <SkeletonBox width={40} height={12} />
        </div>
    );
}