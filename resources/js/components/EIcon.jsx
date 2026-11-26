export default function EIcon({ size = 'w-6 h-6', className = '' }) {
    return (
        <span className={`bg-red-600 text-white rounded-full flex items-center justify-center font-bold ${size} ${className}`}>
            E
        </span>
    );
}
