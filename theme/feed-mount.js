  // The same subscription runs in the preview and the Steam library.
  function repaintNews() {
      for (const feed of mountedBars.keys()) {
        const panel=feed.querySelector(".cnf-channel-content");
        const channel=channels.find(c=>c.id===panel.dataset.channel);
        panel.replaceChildren();
        populate(panel,channel);
      }
  }
  followFeed(__DISTRIBUTION__, articles => {
    newsStatus = "这个栏目暂时没有文章。";
    for (const channel of channels) {
      channel.items = articles.filter(a => a.channel === channel.id).map(a => ({
        ...a, body: a.summary, kind: channel.id === "official" ? "新闻" : "版本更新"
      })).sort((a, b) => b.date.localeCompare(a.date));
    }
    if (activeReader?.open) activeReader.addEventListener("close", repaintNews, {once:true});
    else repaintNews();
  }, () => {
    newsStatus = "暂时无法从 Gitee 加载文章。请检查网络后重新打开新闻页。";
    repaintNews();
  }).catch(e => console.warn("GTA VI news subscription:", String(e)));
