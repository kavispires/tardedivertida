import { useMemo } from 'react';
// Ant Design Resources
import { Flex, Modal, Space } from 'antd';
// Types
import type { GamePlayers, GamePlayer } from 'types/game';
import type { SuspectCardData as SuspectCardType, TestimonyStatementCardData } from 'types/tdr';
// Hooks
import { useCardWidth } from '@hooks/useCardWidth';
import { useMock } from '@hooks/useMock';
// Components
import {
  AnswerKindaNoButton,
  AnswerMaybeYesButton,
  AnswerNoButton,
  AnswerYesButton,
} from '@components/buttons/AnswerButtons';
import { SuspectCard } from '@components/cards/SuspectCard';
import { Translate } from '@components/language/Translate';
import { Step, type StepProps } from '@components/steps/Step';
import { StepTitle } from '@components/text/StepTitle';
import { Title } from '@components/text/Title';
// Internal
import type { SubmitAnswerPayload } from './utils/types';
import { mockAnswer } from './utils/mock';
import { CharactersBoard } from './components/CharactersBoard';
import { QuestionHistory } from './components/QuestionHistory';

type StepAnswerTheQuestionProps = {
  players: GamePlayers;
  user: GamePlayer;
  turnOrder: TurnOrder;
  characters: SuspectCardType[];
  questionsHistory: TestimonyStatementCardData[];
  activePlayer: GamePlayer;
  onSubmitAnswer: (payload: SubmitAnswerPayload) => void;
  currentQuestion: TestimonyStatementCardData;
} & Pick<StepProps, 'announcement'>;

export function StepAnswerTheQuestion({
  players,
  user,
  announcement,
  characters,
  questionsHistory,
  onSubmitAnswer,
  currentQuestion,
}: StepAnswerTheQuestionProps) {
  const cardWidth = useCardWidth(10, {
    gap: 16,
    minWidth: 80,
    maxWidth: 100,
    margin: 16,
  });

  // Dev Mock
  useMock(() => {
    onSubmitAnswer({ answer: mockAnswer() });
  });

  const playerSuspect = useMemo(() => {
    return characters.find((character) => character.id === user.secretCharacterId);
  }, [characters, user]);

  return (
    <Step
      fullWidth
      announcement={announcement}
    >
      <StepTitle>
        <Translate
          pt="Hora de responder"
          en="Time to answer"
        />
      </StepTitle>

      <Modal
        open={!user.ready}
        title={
          <Title
            colorScheme="light"
            size="x-small"
            level={3}
            className="answer-board__question"
          >
            {currentQuestion.statement}?
          </Title>
        }
        closable={false}
        footer={null}
      >
        <div className="answer-board mb-4">
          {playerSuspect && (
            <SuspectCard
              width={cardWidth}
              suspect={playerSuspect}
            />
          )}

          <Flex gap={6}>
            <AnswerNoButton
              onClick={() => user.currentAnswer === undefined && onSubmitAnswer({ answer: -2 })}
              disabled={user.currentAnswer && user.currentAnswer !== -2}
            />
            <AnswerKindaNoButton
              onClick={() => user.currentAnswer === undefined && onSubmitAnswer({ answer: -1 })}
              disabled={user.currentAnswer && user.currentAnswer !== -1}
            />
            <AnswerMaybeYesButton
              onClick={() => user.currentAnswer === undefined && onSubmitAnswer({ answer: 1 })}
              disabled={user.currentAnswer && user.currentAnswer !== 1}
            />
            <AnswerYesButton
              onClick={() => user.currentAnswer === undefined && onSubmitAnswer({ answer: 2 })}
              disabled={user.currentAnswer && user.currentAnswer !== 2}
            />
          </Flex>
        </div>
      </Modal>

      <Space align="start">
        <CharactersBoard
          characters={characters}
          players={players}
          user={user}
          questionsHistory={questionsHistory}
        />
        <QuestionHistory
          players={players}
          questionsHistory={questionsHistory}
          user={user}
        />
      </Space>
    </Step>
  );
}
