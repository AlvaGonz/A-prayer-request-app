import React from 'react';
import './InteractiveHoverButton.css';

const InteractiveHoverButton = React.forwardRef(
  ({ text = 'Button', className = '', onClick, disabled, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={`interactive-hover-btn btn btn--primary ${className}`}
        onClick={onClick}
        disabled={disabled}
        {...props}
      >
        <span className="interactive-hover-btn__text">{text}</span>
      </button>
    );
  }
);

InteractiveHoverButton.displayName = 'InteractiveHoverButton';
export { InteractiveHoverButton };
