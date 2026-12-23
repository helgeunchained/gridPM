import { canAccessChannel, companyCan } from './public/project-data.js';

export async function syncProjects(client, workspaceId, projects) {
  for (const [ordinal, project] of projects.entries()) {
    const { id, method, deadline, items, links, ...details } = project;
    await client.query(
      `INSERT INTO projects(workspace_id,id,ordinal,method,deadline,details)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (workspace_id,id) DO UPDATE SET ordinal=EXCLUDED.ordinal, method=EXCLUDED.method, deadline=EXCLUDED.deadline, details=EXCLUDED.details`,
      [workspaceId,id,ordinal,method,deadline,details]
    );
    for (const [rank, item] of items.entries()) {
      const { id: itemId, type, title, status, approval, ...itemDetails } = item;
      await client.query(
        `INSERT INTO project_items(workspace_id,project_id,id,ordinal,item_type,title,status,details)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (workspace_id,project_id,id) DO UPDATE SET ordinal=EXCLUDED.ordinal, item_type=EXCLUDED.item_type,
         title=EXCLUDED.title, status=EXCLUDED.status, details=EXCLUDED.details`,
        [workspaceId,id,itemId,rank,type,title,status,itemDetails]
      );
      if (approval) {
        await client.query(
          `INSERT INTO item_approvals(workspace_id,project_id,item_id,decision,file_required,asset_id,history,configuration)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
           ON CONFLICT (workspace_id,project_id,item_id) DO UPDATE SET decision=EXCLUDED.decision, file_required=EXCLUDED.file_required,
           asset_id=EXCLUDED.asset_id, history=EXCLUDED.history, configuration=EXCLUDED.configuration`,
          [workspaceId,id,itemId,approval.decision,approval.fileRequired,approval.assetId,JSON.stringify(approval.history || []),{workflowId:approval.workflowId,steps:approval.steps,stageIndex:approval.stageIndex,version:approval.version,customSteps:approval.customSteps}]
        );
      }
    }
    await client.query(
      `DELETE FROM item_dependencies d WHERE (d.workspace_id,d.project_id)=($1,$2)
       AND NOT EXISTS (SELECT 1 FROM jsonb_to_recordset($3::jsonb) AS keep(source text,target text,type text)
         WHERE (d.source_id,d.target_id,d.relation_type)=(keep.source,keep.target,keep.type))`,
      [workspaceId,id,JSON.stringify(links)]
    );
    for (const link of links) {
      await client.query(
        'INSERT INTO item_dependencies(workspace_id,project_id,source_id,target_id,relation_type) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',
        [workspaceId,id,link.source,link.target,link.type]
      );
    }
  }
}

export async function createChatNotifications(client, workspaceId, projectId, message) {
  const recipients = message.mentions.filter(id => id !== message.authorId);
  if (!recipients.length) return;
  await client.query(`
    INSERT INTO chat_notifications (workspace_id,id,recipient_id,project_id,channel_id,message_id,created_at)
    SELECT $1,id,recipient,$2,$3,$4,$5
    FROM jsonb_to_recordset($6::jsonb) AS notice(id text,recipient text)
    ON CONFLICT (workspace_id,recipient_id,message_id) DO NOTHING
  `, [workspaceId,projectId,message.channelId,message.id,message.createdAt,
    JSON.stringify(recipients.map(recipient=>({id:message.id+':'+recipient,recipient})))]);
}

export async function markChatNotificationRead(client, workspaceId, id, recipientId) {
  const { rows } = await client.query(`
    UPDATE chat_notifications SET read_at=COALESCE(read_at,now())
    WHERE workspace_id=$1 AND id=$2 AND recipient_id=$3 RETURNING id
  `, [workspaceId,id,recipientId]);
  return rows.length>0;
}

export async function readWorkspace(client, id, recipient=null) {
  const { rows:[row] } = await client.query(`
    SELECT w.revision, w.data || jsonb_build_object(
      'bookings',COALESCE((
        SELECT jsonb_agg(b.details || jsonb_build_object('id',b.id,'projectId',b.project_id,
          'itemId',b.item_id,'day',b.work_day,'personId',b.person_id,'minutes',b.minutes)
          ORDER BY b.details->>'at',b.id)
        FROM project_bookings b WHERE b.workspace_id=w.id
      ),'[]'::jsonb),
      'assetFolders',COALESCE((
        SELECT jsonb_agg(jsonb_build_object('id',f.id,'parentId',f.parent_id,'projectId',f.project_id,
          'library',f.library,'name',f.name,'createdAt',f.created_at,'createdBy',f.created_by))
        FROM asset_folders f WHERE f.workspace_id=w.id
      ),'[]'::jsonb),
      'assets',COALESCE(w.data->'assets','[]'::jsonb) || COALESCE((
        SELECT jsonb_agg(jsonb_build_object('id',v.id,'rootId',f.id,'projectId',f.project_id,'library',f.library,
          'folderId',f.folder_id,'version',v.version,'filename',v.filename,'baseTitle',f.name,
          'title',f.name || ' (Version ' || v.version || ')','provider','upload','size',octet_length(v.content),
          'uploadedBy',v.uploaded_by,'uploadedAt',v.uploaded_at) ORDER BY v.uploaded_at)
        FROM asset_files f JOIN asset_versions v ON (v.workspace_id,v.file_id)=(f.workspace_id,f.id)
        WHERE f.workspace_id=w.id
      ),'[]'::jsonb),
      'projects', COALESCE((
      SELECT jsonb_agg(p.details || jsonb_build_object(
        'id',p.id,'method',p.method,'deadline',p.deadline,
        'items',COALESCE((
          SELECT jsonb_agg(i.details || jsonb_build_object('id',i.id,'type',i.item_type,'title',i.title,'status',i.status)
            || CASE WHEN a.item_id IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('approval',jsonb_strip_nulls(jsonb_build_object(
              'decision',a.decision,'fileRequired',a.file_required,'assetId',a.asset_id,'history',a.history)) || a.configuration) END ORDER BY i.ordinal)
          FROM project_items i LEFT JOIN item_approvals a ON (a.workspace_id,a.project_id,a.item_id)=(i.workspace_id,i.project_id,i.id)
          WHERE (i.workspace_id,i.project_id)=(p.workspace_id,p.id)
        ),'[]'::jsonb),
        'links',COALESCE((
          SELECT jsonb_agg(jsonb_build_object('source',source_id,'target',target_id,'type',relation_type) ORDER BY source_id,target_id)
          FROM item_dependencies d WHERE (d.workspace_id,d.project_id)=(p.workspace_id,p.id)
        ),'[]'::jsonb)
      ) ORDER BY p.ordinal)
      FROM projects p WHERE p.workspace_id=w.id
    ),'[]'::jsonb)) AS data,
    COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id',n.id,'projectId',n.project_id,'channelId',n.channel_id,
        'messageId',n.message_id,'createdAt',n.created_at,'readAt',n.read_at) ORDER BY n.created_at DESC,n.id)
      FROM chat_notifications n WHERE n.workspace_id=w.id AND n.recipient_id=$2
    ),'[]'::jsonb) AS notifications,
    coalesce(inbox.state,'{}'::jsonb) AS inbox, coalesce(inbox.revision,0) AS "inboxRevision"
    FROM demo_workspace w LEFT JOIN recipient_inbox inbox ON inbox.workspace_id=w.id AND inbox.recipient_id=$2
    WHERE w.id=$1
  `, [id,recipient]);
  if(row&&recipient!==null){
    const settings=row.data.companySettings;
    if(settings){
      if(!companyCan(row.data,recipient,'users','view'))delete settings.invitations;
      if(!companyCan(row.data,recipient,'billing','view')){
        const billing=settings.billing;
        settings.billing=companyCan(row.data,recipient,'users','view')&&billing?{seats:billing.seats,assigned:billing.assigned}:undefined;
      }
    }
    const projects=new Map(row.data.projects.map(project=>[project.id,project]));
    row.data.channels=(row.data.channels||[]).filter(channel=>canAccessChannel(row.data,projects.get(channel.projectId),channel,recipient));
    const visible=new Set(row.data.channels.map(channel=>channel.id));
    row.data.messages=(row.data.messages||[]).filter(message=>visible.has(message.channelId));
    row.notifications=row.notifications.filter(notice=>visible.has(notice.channelId));
  }
  return row;
}

export async function syncBookings(client,workspace,entries){
  if(!entries?.length)return;
  const rows=entries.map(({id,projectId,itemId,personId,day,minutes,...details})=>({
    id,project_id:projectId,item_id:itemId,person_id:personId,work_day:day,minutes,details
  }));
  await client.query(`INSERT INTO project_bookings(workspace_id,id,project_id,item_id,person_id,work_day,minutes,details)
    SELECT $1,id,project_id,item_id,person_id,work_day,minutes,details FROM jsonb_to_recordset($2::jsonb)
    AS b(id uuid,project_id text,item_id text,person_id text,work_day date,minutes int,details jsonb)
    ON CONFLICT(workspace_id,id) DO UPDATE SET details=EXCLUDED.details
    WHERE project_bookings.details IS DISTINCT FROM EXCLUDED.details`,[workspace,JSON.stringify(rows)]);
}
