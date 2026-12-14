import React from 'react';
import { Calendar, Clock, ExternalLink, User } from 'lucide-react';
import type { ExtractedArticle } from '../types/reader';

interface ReaderArticleProps {
  article: ExtractedArticle | null;
  onClose: () => void;
}

/**
 * Renders an extracted, sanitized article inside the Reader Mode surface.
 */
export const ReaderArticle: React.FC<ReaderArticleProps> = ({
  article,
  onClose,
}) => {
  if (!article) {
    return (
      <div className="rfa-empty-state" role="status">
        <h2>No structured article detected</h2>
        <p>
          ReadForAll could not isolate a main article on this page. Try opening
          a blog post, news story, or documentation page, or return to the
          original view.
        </p>
        <button
          type="button"
          className="rfa-btn rfa-btn-primary"
          onClick={onClose}
        >
          Return to page
        </button>
      </div>
    );
  }

  return (
    <article aria-labelledby="rfa-reader-title">
      <header className="rfa-article-header">
        {article.siteName && (
          <span className="rfa-article-site">{article.siteName}</span>
        )}
        <h1 id="rfa-reader-title" className="rfa-article-title">
          {article.title}
        </h1>
        <div className="rfa-article-meta">
          {article.byline && (
            <span className="rfa-toolbar-group" style={{ gap: '5px' }}>
              <User size={14} aria-hidden="true" />
              <span>{article.byline}</span>
            </span>
          )}
          {article.publishedTime && (
            <span className="rfa-toolbar-group" style={{ gap: '5px' }}>
              <Calendar size={14} aria-hidden="true" />
              <span>{article.publishedTime}</span>
            </span>
          )}
          <span className="rfa-toolbar-group" style={{ gap: '5px' }}>
            <Clock size={14} aria-hidden="true" />
            <span>{article.estimatedMinutes} min read</span>
          </span>
          {article.sourceUrl && (
            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rfa-toolbar-group"
              style={{ gap: '4px', color: 'inherit' }}
            >
              <ExternalLink size={14} aria-hidden="true" />
              <span>Original page</span>
            </a>
          )}
        </div>
      </header>

      {/* article.sanitizedHtml is strictly sanitized via DOMPurify before reaching this component */}
      <div
        className="rfa-article-content"
        dangerouslySetInnerHTML={{ __html: article.sanitizedHtml }}
      />
    </article>
  );
};
