import { motion, AnimatePresence } from 'motion/react';
import { useState } from 'react';
// Ant Design Resources
import { QuestionCircleOutlined } from '@ant-design/icons';
import { Button, Flex, Input, Popover, Space, Tooltip } from 'antd';
// Types
import type { GamePlayers, GamePlayer } from 'types/game';
import type { SuspectCardData, TestimonyStatementCardData } from 'types/tdr';
// Hooks
import { useCountdown } from '@hooks/useCountdown';
import { useLanguage } from '@hooks/useLanguage';
// Components
import { SendButton } from '@components/buttons/SendButton';
import { Popconfirm } from '@components/general/Popconfirm';
import { Translate } from '@components/language/Translate';
import { SpaceContainer } from '@components/layout/SpaceContainer';
import { PlayerAvatarName } from '@components/player/PlayerAvatarName';
import { PlayersTurnOrder } from '@components/players/PlayersTurnOrder';
import { Step, type StepProps } from '@components/steps/Step';
import { RuleInstruction } from '@components/text/RuleInstruction';
import { StepTitle } from '@components/text/StepTitle';
import { TimerBar } from '@components/timers/TimerBar';
// Internal
import type { SubmitPromptPayload } from './utils/types';
import { CharactersBoard } from './components/CharactersBoard';
import { QuestionHistory } from './components/QuestionHistory';

type StepSelectPromptProps = {
  players: GamePlayers;
  user: GamePlayer;
  turnOrder: TurnOrder;
  characters: SuspectCardData[];
  questionsHistory: TestimonyStatementCardData[];
  onSubmitPrompt: (payload: SubmitPromptPayload) => void;
  onTriggerGuessing: () => void;
  activePlayerId: UID;
  waitDuration: number;
} & Pick<StepProps, 'announcement'>;

export function StepSelectPrompt({
  players,
  user,
  announcement,
  turnOrder,
  characters,
  questionsHistory,
  onSubmitPrompt,
  onTriggerGuessing,
  activePlayerId,
  waitDuration,
}: StepSelectPromptProps) {
  const [typedQuestion, setTypedQuestion] = useState('');
  const [disableSubmit, setDisableSubmit] = useState(true);
  const { translate } = useLanguage();

  const suggestedQuestions = user.suggestedQuestions || [];
  const { targetPlayerId, guesserPlayerId } = user;

  // Timer to make the submit button available, this allows other players to react to the previous answer first
  const { timeLeft } = useCountdown({
    duration: waitDuration,
    autoStart: true,
    onExpire: () => setDisableSubmit(false),
  });

  return (
    <Step
      fullWidth
      announcement={announcement}
    >
      <StepTitle>
        <Translate
          pt="Pergunta"
          en="Question"
        />
      </StepTitle>

      <RuleInstruction type="action">
        <Translate
          en="Write a vibe question that will help you identify your opponent {player}'s characters.
          <br/>
          For example: 'Would they be a good villain in a horror movie?', 'Do they know how to whistle?'
          <br/>
          Your question cannot be about their character's physical traits, but about their vibe or
              personality."
          pt="Escreva uma pergunta de vibe que te ajude a identificar os personagens do seu oponente {player}
          <br/>
          Por exemplo: 'Eles seriam um bom vilão em um filme de terror?, ou 'Eles sabem assobiar?'
          <br/>
          Sua pergunta não pode ser sobre traços físicos do personagem, mas sobre a vibe ou personalidade
              dele."
          values={{
            player: <PlayerAvatarName player={players[targetPlayerId]} />,
          }}
        />
      </RuleInstruction>

      <SpaceContainer size="large">
        <Space.Compact>
          <Input
            size="large"
            style={{ minWidth: 200, width: '30vw', maxWidth: 384 }}
            value={typedQuestion}
            onChange={(e) => setTypedQuestion(e.target.value)}
            placeholder={translate({
              pt: 'Escreva sua pergunta de vibe aqui...',
              en: 'Write your vibe question here...',
            })}
          />
          <SendButton
            size="large"
            disabled={disableSubmit || typedQuestion.trim().length < 5}
            onClick={() => onSubmitPrompt({ question: typedQuestion })}
          >
            <Translate
              pt="Enviar"
              en="Send"
            />
          </SendButton>
        </Space.Compact>

        <Popover
          title={
            <Translate
              pt="Está sem criatividade? Selecione uma dessas sugestões:"
              en="Out of ideas? Select one of these suggestions:"
            />
          }
          content={
            <Flex
              vertical
              gap={8}
              style={{ maxWidth: 480 }}
            >
              {suggestedQuestions.map((suggestedQuestion: TestimonyStatementCardData) => (
                <Tooltip
                  key={suggestedQuestion.id}
                  title={
                    disableSubmit ? (
                      <Translate
                        en="Wait {seconds} seconds so the players have time to react to the previous answer before selecting the next question."
                        pt="Aguarde {seconds} segundos para que os jogadores tenham tempo de reagir à resposta anterior antes de selecionar a próxima pergunta."
                        values={{ seconds: waitDuration }}
                      />
                    ) : undefined
                  }
                >
                  <span className="full-width">
                    <Button
                      block
                      style={{
                        whiteSpace: 'normal',
                      }}
                      onClick={() => onSubmitPrompt({ questionId: suggestedQuestion.id })}
                      disabled={disableSubmit}
                    >
                      {suggestedQuestion.statement}
                    </Button>
                  </span>
                </Tooltip>
              ))}
            </Flex>
          }
          trigger="click"
        >
          <Button
            size="large"
            icon={<QuestionCircleOutlined />}
          />
        </Popover>

        {questionsHistory.length >= 2 && (
          <Popconfirm
            title={
              <Translate
                en="Are you sure you want to guess?"
                pt="Tem certeza que deseja tentar adivinhar?"
              />
            }
            description={
              <Translate
                en="All players will be given a chance to make their guess.
                <br/>
                The game will end after this round."
                pt="Todos os jogadores terão a chance de fazer sua adivinhação.
                <br/>
                O jogo terminará após esta rodada."
              />
            }
            onConfirm={onTriggerGuessing}
          >
            <Button
              size="large"
              disabled={disableSubmit}
            >
              <Translate
                pt="Adivinhar"
                en="Guess"
              />
            </Button>
          </Popconfirm>
        )}
      </SpaceContainer>

      <AnimatePresence initial={false}>
        {timeLeft > 0 && (
          <motion.div
            key="prompt-timer"
            className="full-width"
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <TimerBar
              value={timeLeft}
              total={waitDuration}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <SpaceContainer>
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
      </SpaceContainer>

      <PlayersTurnOrder
        players={players}
        order={turnOrder}
        activePlayerId={activePlayerId}
        reorderByUser={guesserPlayerId}
      />
    </Step>
  );
}
