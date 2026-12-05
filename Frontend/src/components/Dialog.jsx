import { useEffect, useId } from 'react';
import Icon from './Icon';
import '../dialog.css';

// Pop-up window in the Figma style.
//   title    - heading in the top row
//   subtitle - small text above the title
//   description - small text under the title
//   avatar   - optional element shown to the left of the title
//   onClose  - called for the X button, a click on the dark background, or Escape
export default function Dialog({ title, subtitle, description, avatar, onClose, children }) {
  const titleId = useId();

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    // keep the page behind from scrolling while the pop-up is open
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div
      className="fm-dialog-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="fm-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="fm-dialog-head">
          <div>
            {avatar}
            <div>
              {subtitle && <small>{subtitle}</small>}
              <h3 id={titleId}>{title}</h3>
              {description && <small className="fm-dialog-description">{description}</small>}
            </div>
          </div>
          <button type="button" className="fm-dialog-close" aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}