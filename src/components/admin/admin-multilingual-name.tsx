import {
  resolveMultilingualNameEntries,
  type NamedTranslation,
} from '@/lib/multilingual-name';

const badgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '0 5px',
  borderRadius: 4,
  background: 'var(--ant-color-fill-tertiary, rgba(0, 0, 0, 0.06))',
  color: 'var(--ant-color-text-secondary, rgba(0, 0, 0, 0.55))',
  fontSize: 10,
  lineHeight: '16px',
  fontWeight: 600,
  flexShrink: 0,
};

/**
 * 后台列表通用多语言名称单元格：主行显示默认语言，副行以语言徽标补充中/英文。
 * compact=true 适用于长字符串表格列：主副行各自单行省略、悬停显示全文，行高保持稳定。
 */
export function AdminMultilingualName({
  translations,
  defaultLocale,
  fallback,
  compact = false,
}: {
  translations?: NamedTranslation[] | null;
  defaultLocale: string;
  fallback?: string;
  compact?: boolean;
}) {
  const entries = resolveMultilingualNameEntries(translations ?? [], defaultLocale);
  if (!entries.length) return <span>{fallback ?? '—'}</span>;

  const [primary, ...secondary] = entries;
  const ellipsisStyle: React.CSSProperties = compact
    ? { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
    : {};

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 2 : 4,
        lineHeight: 1.35,
        minWidth: 0,
      }}
    >
      <span
        title={primary.name}
        style={{
          fontWeight: 600,
          color: 'var(--ant-color-text, rgba(0, 0, 0, 0.88))',
          ...ellipsisStyle,
        }}
      >
        {primary.name}
      </span>
      {secondary.length ? (
        <span
          style={{
            display: 'flex',
            flexWrap: compact ? 'nowrap' : 'wrap',
            gap: '4px 10px',
            fontSize: 12,
            color: 'var(--ant-color-text-secondary, rgba(0, 0, 0, 0.45))',
            minWidth: 0,
          }}
        >
          {secondary.map((item) => (
            <span
              key={item.locale}
              title={`${item.badge} ${item.name}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                ...(compact ? { flex: '1 1 0', minWidth: 0 } : {}),
              }}
            >
              <span style={badgeStyle}>{item.badge}</span>
              <span style={{ ...ellipsisStyle, minWidth: 0 }}>{item.name}</span>
            </span>
          ))}
        </span>
      ) : null}
    </div>
  );
}
