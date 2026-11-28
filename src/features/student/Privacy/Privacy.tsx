import { WorkspaceGate } from './components/WorkspaceGate';
import { LinkedProject } from './components/LinkedProject';
import { Manager } from './components/Manager';

export default function Privacy() {
  return (
    <WorkspaceGate title="Privacy settings" whenNone={<LinkedProject />}>
      {(ws) => (
        <Manager
          key={`${ws.project.status}-${ws.project.privacy}`}
          team={ws.team}
          project={ws.project}
          isLeader={ws.isLeader}
        />
      )}
    </WorkspaceGate>
  );
}
