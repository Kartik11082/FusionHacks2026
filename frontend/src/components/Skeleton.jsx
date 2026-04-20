import './Skeleton.css';

export default function Skeleton({ width, height, borderRadius = 'var(--radius-sm)' }) {
  return (
    <div 
      className="skeleton-box" 
      style={{ width, height, borderRadius }}
    />
  );
}
