import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Master copies of the classic site (code, database dumps, picture library) are for the
// site admins only. The signed-in user must be an admin; the file's private location is
// read with the service role and turned into a short-lived download link here, on the server.
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Please sign in as an admin to download' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Only the site admins can download the master copies' }, { status: 403 });
    }

    const { id } = await req.json().catch(() => ({}));
    if (!id || typeof id !== 'string') return Response.json({ error: 'Missing item id' }, { status: 400 });

    const item = await base44.asServiceRole.entities.ArchiveItem.get(id).catch(() => null);
    if (!item?.file_uri) return Response.json({ error: 'No archived file for this item' }, { status: 404 });

    const { signed_url } = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
      file_uri: item.file_uri,
      expires_in: 300,
    });
    return Response.json({ url: signed_url, file_name: item.file_name || null });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
