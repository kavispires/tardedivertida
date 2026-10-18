// Types
import type { PhaseProps } from 'types/game';
// Hooks
import { useStep } from '@hooks/useStep';
// Icons
import { BuildingIcon } from '@icons/BuildingIcon';
import { WalkieTalkieIcon } from '@icons/WalkieTalkieIcon';
// Components
import { Icon } from '@components/general/Icon';
import { Translate } from '@components/language/Translate';
import { Surface } from '@components/layout/Surface';
import { PhaseAnnouncement } from '@components/phases/PhaseAnnouncement';
import { PhaseContainer } from '@components/phases/PhaseContainer';
import { RoundAnnouncement } from '@components/round/RoundAnnouncement';
import { StepSwitcher } from '@components/steps/StepSwitcher';
// Internal
import type { PhaseDeclarationState } from './utils/types';
import { BOMBA_RELOGIO_PHASES } from './utils/constants';
import { useOnSubmitDeclarationAPIRequest } from './utils/api-requests';
import { useActivePlayers } from './utils/useActivePlayers';
import { RedWireHighlight } from './components/Highlights';
import { StepDeclaration } from './StepDeclaration';

export function PhaseDeclaration({ players, state, user }: PhaseProps<PhaseDeclarationState>) {
  const { step, goToNextStep, setStep } = useStep();

  const onDeclare = useOnSubmitDeclarationAPIRequest(setStep);
  const { currentInvestigator: nextInvestigator, isTheCurrentInvestigator: isTheNextInvestigator } =
    useActivePlayers(state.status, players);

  const announcement = (
    <PhaseAnnouncement
      icon={<BuildingIcon />}
      title={
        <Translate
          pt="Declaração"
          en="Declaration"
        />
      }
      currentRound={state?.round?.current}
      type="overlay"
    >
      <Surface>
        <Icon icon={<WalkieTalkieIcon />} />
        <Translate
          pt="Todos em seus postos! O que você tem ai?"
          en="Everyone to your posts! What do you have there?"
        />
      </Surface>
    </PhaseAnnouncement>
  );

  return (
    <PhaseContainer
      phase={state?.phase}
      allowedPhase={BOMBA_RELOGIO_PHASES.DECLARATION}
    >
      <StepSwitcher
        step={step}
        players={players}
      >
        {/* Step 0 */}
        <RoundAnnouncement
          round={state?.round}
          onPressButton={goToNextStep}
          buttonText=" "
          time={state?.round?.current === 1 ? 10 : 5}
          unskippable
        >
          <Surface contained>
            <Translate
              en="There's a bomb in the building and terrorists among us! We need to cut all {redWires} red wires!!!"
              pt="Há uma bomba no prédio e terroristas entre nós! Precisamos cortar todos os {redWires} fios vermelhos!!!"
              values={{
                redWires: <RedWireHighlight>{state.dataCounts.wires}</RedWireHighlight>,
              }}
            />
          </Surface>
        </RoundAnnouncement>

        {/* Step 0 */}
        <StepDeclaration
          user={user}
          players={players}
          announcement={announcement}
          dataCounts={state.dataCounts}
          nextInvestigator={nextInvestigator}
          isTheNextInvestigator={isTheNextInvestigator}
          onDeclare={onDeclare}
          status={state.status}
          round={state.round}
        />
      </StepSwitcher>
    </PhaseContainer>
  );
}
