local root = vim.fs.dirname(vim.fs.dirname(debug.getinfo(1, 'S').source:sub(2)))
local function themes(prefix)
  local names = {}
  for name, kind in vim.fs.dir(root .. '/sources') do
    if kind == 'directory' and vim.startswith(name, prefix)
      and vim.fn.filereadable(root .. '/env/.' .. name .. '.env') == 1 then
      table.insert(names, name)
    end
  end
  table.sort(names)
  return names
end

local function register(command, action)
  vim.api.nvim_create_user_command(command, function(opts)
    local name = opts.args
    if name == '' then
      local path = vim.fs.relpath(root, vim.api.nvim_buf_get_name(0)) or ''
      name = path:match('^sources/([^/]+)/') or path:match('^preview/([^/]+)/')
        or path:match('^env/%.(.+)%.env$')
    end
    local choices = themes('')
    if vim.tbl_contains(choices, name) then
      action(name)
    elseif opts.args == '' then
      vim.ui.select(choices, { prompt = command .. ' theme' }, function(choice)
        if choice then action(choice) end
      end)
    else
      vim.notify('Unknown theme. Choose from ' .. table.concat(choices, ', '), vim.log.levels.ERROR)
    end
  end, { nargs = '?', complete = themes })
end

register('ThemeSource', function(name)
  vim.cmd.edit(vim.fn.fnameescape(root .. '/sources/' .. name .. '/js/app.js'))
end)
register('ThemePreview', function(name)
  vim.cmd.edit(vim.fn.fnameescape(root .. '/preview/' .. name .. '/index.html'))
end)

local function run(name, mode)
  local effect = mode == 'production' and 'Clear and rebuild' or 'Start dev server on port 8080 and write'
  if vim.fn.confirm(effect .. ' preview/' .. name .. '/assets?', '&Run\n&Cancel', 2) ~= 1 then return end
  vim.cmd('botright 12new')
  -- Let dotenv load the selected theme even when the shell exports another one.
  local env = vim.fn.environ()
  env.NODE_ENV = name
  for _, key in ipairs({ 'PROJECT_DOMAIN', 'PROJECT_PLATFORM', 'PROJECT_SOURCE', 'PROJECT_DEST' }) do
    env[key] = nil
  end
  vim.fn.jobstart({ root .. '/node_modules/.bin/encore', mode }, {
    cwd = root, term = true, clear_env = true, env = env,
  })
  vim.wo.winbar = name .. ' | Encore ' .. mode
  vim.cmd.startinsert()
end

register('ThemeDev', function(name) run(name, 'dev-server') end)
register('ThemeBuild', function(name) run(name, 'production') end)
