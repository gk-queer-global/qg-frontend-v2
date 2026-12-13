import styled from 'styled-components';
import colors from '../../../styles/colors';

/** Colors chosen for at least 4.5:1 contrast on white. */
const TEXT = '#1F1F1F';
const MUTED = '#4A4A4A';
const ERROR = '#B00020';
const SUCCESS = '#1B6E34';

export const Page = styled.div`
  max-width: 60rem;
  margin: 0 auto;
  padding: 2rem 1rem 3rem;
  color: ${TEXT};
  font-family: inherit;

  h1 {
    font-size: 2rem;
    margin: 0 0 1rem;
  }
`;

export const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: flex-end;
  margin-bottom: 1.5rem;
`;

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-bottom: 1rem;
  min-width: 12rem;

  label {
    font-weight: 600;
  }

  input,
  select,
  textarea {
    font: inherit;
    min-height: 44px;
    padding: 0.5rem 0.75rem;
    border: 2px solid ${MUTED};
    border-radius: 4px;
    color: ${TEXT};
    background: #fff;
  }

  input[aria-invalid='true'],
  select[aria-invalid='true'],
  textarea[aria-invalid='true'] {
    border-color: ${ERROR};
  }

  textarea {
    min-height: 8rem;
  }
`;

export const Hint = styled.span`
  color: ${MUTED};
  font-size: 0.9rem;
`;

export const FieldError = styled.span`
  color: ${ERROR};
  font-weight: 600;
`;

export const Button = styled.button<{ variant?: 'primary' | 'secondary' | 'danger' }>`
  font: inherit;
  font-weight: 600;
  min-height: 44px;
  min-width: 44px;
  padding: 0.5rem 1.25rem;
  border-radius: 4px;
  cursor: pointer;
  border: 2px solid
    ${({ variant }) => (variant === 'danger' ? ERROR : colors.PRIMARY_HOVER)};
  background: ${({ variant }) =>
    variant === 'secondary' ? '#fff' : variant === 'danger' ? ERROR : colors.PRIMARY_HOVER};
  color: ${({ variant }) => (variant === 'secondary' ? colors.PRIMARY_HOVER : '#fff')};

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  &:focus-visible {
    outline: 3px solid ${colors.BAHAMAS_HOVER};
    outline-offset: 2px;
  }
`;

export const ResultList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 1rem;
`;

export const Card = styled.article`
  border: 1px solid #c7c7c7;
  border-radius: 6px;
  padding: 1rem 1.25rem;

  h2 {
    font-size: 1.25rem;
    margin: 0 0 0.5rem;
  }

  a {
    color: ${colors.PRIMARY_HOVER};
  }

  p {
    margin: 0.5rem 0 0;
  }
`;

export const Meta = styled.p`
  color: ${MUTED};
  font-size: 0.95rem;
`;

export const Notice = styled.div<{ tone?: 'error' | 'success' | 'info' }>`
  border-left: 6px solid
    ${({ tone }) => (tone === 'error' ? ERROR : tone === 'success' ? SUCCESS : colors.PRIMARY_HOVER)};
  background: #f6f6f6;
  padding: 0.75rem 1rem;
  margin: 0 0 1rem;

  h2 {
    font-size: 1.1rem;
    margin: 0 0 0.5rem;
  }

  a {
    color: ${ERROR};
  }
`;

export const TextLink = styled.a`
  color: ${colors.PRIMARY_HOVER};
  font-weight: 600;
`;

export const VisuallyHidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

export const ActionRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 1rem;
`;
