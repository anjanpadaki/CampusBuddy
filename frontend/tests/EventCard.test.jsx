import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import '@testing-library/jest-dom';
import EventCard from '../src/components/EventCard';

const event = {
  _id: 'ev1',
  eventName: 'AI Hackathon',
  type: 'Technical',
  date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
  location: 'Main Hall'
};

const renderCard = (myInterest) => {
  const onTeamStatusChange = vi.fn();
  render(
    <EventCard
      event={event}
      isInterested
      myInterest={myInterest}
      onTeamStatusChange={onTeamStatusChange}
    />
  );
  return onTeamStatusChange;
};

const teamInput = () => screen.getByPlaceholderText('Enter Team Name');

describe('EventCard team status', () => {
  it('"Has Team" does not send a team name, so the saved one is kept', () => {
    const onChange = renderCard({ eventId: 'ev1', hasTeam: true, teamName: 'Byte Me' });
    fireEvent.click(screen.getByText(/Has Team/));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('ev1', true);
  });

  it('pressing Enter saves the team name exactly once', () => {
    const onChange = renderCard({ eventId: 'ev1', hasTeam: true, teamName: '' });
    const input = teamInput();
    input.focus();
    fireEvent.change(input, { target: { value: 'Null Pointers' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    // jsdom does not always fire blur from .blur() in fireEvent flows; make sure it happened once.
    if (document.activeElement === input) fireEvent.blur(input);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('ev1', true, 'Null Pointers');
  });

  it('leaving the field without changes does not save', () => {
    const onChange = renderCard({ eventId: 'ev1', hasTeam: true, teamName: 'Byte Me' });
    fireEvent.blur(teamInput());
    expect(onChange).not.toHaveBeenCalled();
  });

  it('trims the team name and limits it to 60 characters', () => {
    const onChange = renderCard({ eventId: 'ev1', hasTeam: true, teamName: '' });
    const input = teamInput();
    expect(input).toHaveAttribute('maxLength', '60');
    fireEvent.change(input, { target: { value: '  Byte Me  ' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith('ev1', true, 'Byte Me');
  });
});
