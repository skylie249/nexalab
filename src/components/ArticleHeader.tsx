import { useTranslations } from "next-intl";
import styles from "./ArticleHeader.module.css";

interface ArticleHeaderProps {
  category: string;
  title: string;
  author: string;
  date: string;
  readTimeMinutes: number;
  /** 작성일과 다를 때만 넘긴다 */
  updatedDate?: string | null;
}

export default function ArticleHeader({ category, title, author, date, readTimeMinutes, updatedDate }: ArticleHeaderProps) {
  const t = useTranslations("postDetail");

  return (
    <header className={styles.header}>
      <div className={styles.category}>🏷️ {category}</div>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.meta}>
        <span className={styles.author}>👤 {author}</span>
        <span className={styles.divider}>·</span>
        <span className={styles.date}>📅 {date}</span>
        {updatedDate && (
          <>
            <span className={styles.divider}>·</span>
            <span className={styles.date}>✏️ {t("updatedPrefix", { date: updatedDate })}</span>
          </>
        )}
        <span className={styles.divider}>·</span>
        <span className={styles.readTime}>⏱️ {t("readTimeSuffix", { minutes: readTimeMinutes })}</span>
      </div>
    </header>
  );
}
