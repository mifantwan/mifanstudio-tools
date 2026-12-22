vim.g.mapleader = ' '
vim.g.netrw_banner = 0
vim.g.netrw_liststyle = 3

vim.opt.number = true
vim.opt.signcolumn = 'yes'
vim.opt.mouse = 'a'
vim.opt.splitright = true
vim.opt.splitbelow = true
vim.opt.autoread = true

local api = vim.api
local config_dir = vim.fn.fnamemodify(debug.getinfo(1, 'S').source:sub(2), ':p:h')
dofile(config_dir .. "/themes.lua")
-- Keep preview HTML accessible while hiding generated bundles and dependencies.
vim.g.netrw_list_hide = [[^node_modules/$,^\.git/$,^\.idea/$,^\.DS_Store$,^assets/$,^codex/$]]
vim.g.netrw_hide = 1
vim.opt.wildignore:append({ '*/node_modules/*', '*/preview/*/assets/*', '*/.nvim/codex/*' })

api.nvim_create_autocmd('FileType', {
  pattern = { 'javascript', 'sass', 'scss', 'css', 'html', 'json', 'jsonc' },
  callback = function(event)
    local width = event.match:match('^json') and 2 or 4
    local options = vim.bo[event.buf]
    options.expandtab = true
    options.shiftwidth = width
    options.softtabstop = width
    options.tabstop = width
  end,
})

local editor
local files
local terminal
local chat
local root
local codex = {
  name = 'ChatGPT',
  command = { 'codex', '--no-alt-screen', '--no-daemon', '--enable', 'memories' },
}
local agy = { name = 'Agy', command = { 'agy' } }
local chat_provider = codex

local function is_window(window)
  return window ~= nil and api.nvim_win_is_valid(window)
end

local function file_target()
  if is_window(editor) then
    vim.g.netrw_chgwin = vim.fn.win_id2win(editor)
  end
end

local function focus_files()
  if is_window(files) then
    api.nvim_set_current_win(files)
    file_target()
    return
  end

  local width = math.min(28, math.max(12, math.floor(vim.o.columns * 0.23)))
  vim.g.netrw_winsize = -width
  vim.cmd.Lexplore({ args = { vim.fn.fnameescape(root or vim.fn.getcwd()) } })
  files = api.nvim_get_current_win()
  vim.wo.winfixwidth = true
  vim.wo.winbar = 'Files'
  file_target()
end

local function toggle_files()
  if is_window(files) then
    api.nvim_win_close(files, false)
    files = nil
  else
    focus_files()
  end
end

local function workspace_codex_home(workspace)
  local canonical_path = vim.uv.fs_realpath(workspace) or workspace
  local home = vim.fs.joinpath(config_dir, 'codex', vim.fn.sha256(canonical_path))
  local ok = pcall(vim.fn.mkdir, home, 'p', tonumber('700', 8))
  if ok and vim.fn.filewritable(home) == 2 then
    return home
  end

  vim.notify('Cannot write to the workspace Codex home: ' .. home, vim.log.levels.ERROR)
end

local function chat_job_running(provider)
  return provider.job ~= nil and vim.fn.jobwait({ provider.job }, 0)[1] == -1
end

local function show_chat(focus, provider)
  provider = provider or chat_provider
  local old_buffer
  if provider.buffer == nil or not api.nvim_buf_is_valid(provider.buffer)
    or not chat_job_running(provider) then
    if vim.fn.executable(provider.command[1]) == 0 then
      vim.notify(provider.command[1] .. ' is not on PATH.', vim.log.levels.WARN)
      return
    end

    local workspace = root or vim.fn.getcwd()
    local options = { cwd = workspace, term = true }
    if provider == codex then
      local codex_home = workspace_codex_home(workspace)
      if not codex_home then
        return
      end
      options.env = { CODEX_HOME = codex_home }
    end

    local buffer = api.nvim_create_buf(false, true)
    vim.bo[buffer].bufhidden = 'hide'
    local ok, job = pcall(api.nvim_buf_call, buffer, function()
      return vim.fn.jobstart(provider.command, options)
    end)
    if not ok or job <= 0 then
      api.nvim_buf_delete(buffer, { force = true })
      vim.notify('Could not start ' .. provider.name .. ': ' .. tostring(job), vim.log.levels.ERROR)
      return
    end
    old_buffer = provider.buffer
    provider.buffer = buffer
    provider.job = job
  end

  if not is_window(chat) then
    local previous = api.nvim_get_current_win()
    local width = math.min(48, math.max(18, math.floor(vim.o.columns * 0.35)))
    vim.cmd('botright ' .. width .. 'vsplit')
    chat = api.nvim_get_current_win()
    vim.wo[chat].winfixwidth = true
    if not focus then
      api.nvim_set_current_win(previous)
    end
  end

  api.nvim_win_set_buf(chat, provider.buffer)
  if old_buffer and api.nvim_buf_is_valid(old_buffer) then
    api.nvim_buf_delete(old_buffer, { force = true })
  end
  vim.wo[chat][0].number = false
  vim.wo[chat][0].signcolumn = 'no'
  vim.wo[chat].winbar = 'AI Chat | ' .. provider.name
  chat_provider = provider

  if focus then
    api.nvim_set_current_win(chat)
    if chat_job_running(provider) then
      vim.cmd.startinsert()
    end
  end
end

local function switch_chat()
  show_chat(true, chat_provider == codex and agy or codex)
end

local function focus_editor()
  if is_window(editor) then
    api.nvim_set_current_win(editor)
  end
end

local function show_terminal()
  if is_window(terminal) then
    api.nvim_set_current_win(terminal)
    return
  end

  vim.cmd('botright 12new')
  vim.cmd.terminal()
  terminal = api.nvim_get_current_win()
  vim.wo.number = false
  vim.wo.signcolumn = 'no'
  vim.wo.winfixheight = true
  vim.wo.winbar = 'Terminal'
end

local function focus_terminal()
  show_terminal()
  vim.cmd.startinsert()
end

local function toggle_chat()
  if is_window(chat) and api.nvim_get_current_win() == chat then
    focus_editor()
    api.nvim_win_close(chat, false)
    chat = nil
  else
    show_chat(true)
  end
end

api.nvim_create_user_command('Files', toggle_files, {})
api.nvim_create_user_command('FocusFiles', focus_files, {})
api.nvim_create_user_command('AIChat', function() show_chat(true) end, {})
api.nvim_create_user_command('SwitchAIChat', switch_chat, {})
api.nvim_create_user_command('AISwitch', function(opts)
  if opts.args == '' then
    switch_chat()
  elseif opts.args == 'codex' then
    show_chat(true, codex)
  elseif opts.args == 'agy' then
    show_chat(true, agy)
  else
    vim.notify('Use :AISwitch codex or :AISwitch agy.', vim.log.levels.WARN)
  end
end, {
  nargs = '?',
  complete = function(prefix)
    return vim.tbl_filter(function(provider) return vim.startswith(provider, prefix) end, { 'codex', 'agy' })
  end,
  desc = 'Switch AI chat between Codex and Agy',
})
api.nvim_create_user_command('FocusEditor', focus_editor, {})
vim.keymap.set('n', '<F2>', toggle_files, { desc = 'Toggle file tree' })
vim.keymap.set('n', '<F3>', focus_editor, { desc = 'Focus editor' })
vim.keymap.set('n', '<F4>', toggle_chat, { desc = 'Focus or hide AI chat' })
vim.keymap.set('n', '<F5>', focus_terminal, { desc = 'Focus terminal' })
vim.keymap.set('n', '<F6>', focus_files, { desc = 'Focus file tree' })
vim.keymap.set('i', '<F6>', '<Esc><Cmd>FocusFiles<CR>', { desc = 'Focus file tree' })
vim.keymap.set({ 'n', 'i', 't' }, '<F7>', '<Cmd>confirm qall<CR>', { desc = 'Quit Neovim' })
vim.keymap.set('n', '<F8>', switch_chat, { desc = 'Switch ChatGPT and Agy' })
vim.keymap.set('i', '<F8>', '<Esc><Cmd>SwitchAIChat<CR>', { desc = 'Switch ChatGPT and Agy' })
vim.keymap.set('t', '<F8>', [[<C-\><C-n><Cmd>SwitchAIChat<CR>]], { desc = 'Switch ChatGPT and Agy' })
vim.keymap.set({ 'n', 'i' }, '<C-\\>', '<Cmd>vsplit<CR>', { desc = 'Split editor right', nowait = true })
vim.keymap.set('t', '<F2>', [[<C-\><C-n><Cmd>Files<CR>]], { desc = 'Toggle file tree' })
vim.keymap.set('t', '<F3>', [[<C-\><C-n><Cmd>FocusEditor<CR>]], { desc = 'Focus editor' })
vim.keymap.set('t', '<F4>', [[<C-\><C-n><F4>]], { remap = true, desc = 'Hide AI chat' })
vim.keymap.set('t', '<F5>', [[<C-\><C-n><F5>]], { remap = true, desc = 'Focus terminal' })
vim.keymap.set('t', '<F6>', [[<C-\><C-n><Cmd>FocusFiles<CR>]], { desc = 'Focus file tree' })

api.nvim_create_autocmd({ 'FocusGained', 'TermLeave' }, { command = 'checktime' })

api.nvim_create_autocmd('VimEnter', {
  once = true,
  callback = function()
    if #api.nvim_list_uis() == 0 then return end
    if vim.fn.argc() == 1 and vim.fn.isdirectory(vim.fn.argv(0)) == 1 then
      api.nvim_set_current_dir(vim.fn.argv(0))
      vim.cmd.enew()
    end
    root = vim.fn.getcwd()
    editor = api.nvim_get_current_win()
    focus_files()
    focus_editor()
    show_chat(false)
    show_terminal()
    focus_editor()
  end,
})
