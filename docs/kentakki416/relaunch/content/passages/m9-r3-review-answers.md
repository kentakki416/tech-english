# M9-R3 の問題の正解・解説・和訳・用語集

段落の番号は学習者が画面で見る番号（見出しとコードには付かない）。

見直しと G2 の結果を直した後の 50 件（公開したもの）から書き出した。「検証モデル」は生成のときの検証モデルの答えで、G2 の後に選択肢か設問文を変えた 25 問（うち 2 問は設問文の書き方だけ。`m9-r3-review-list.md` の「見直しと G2 の結果」）では直す前の選択肢に対するもの（正解の位置は変えていない）。

========== 問題 3519：Data Flow（Normal・255 語）==========

Q1（detail）正解 B（検証モデル B）
  設問の和訳：本文によると、複数のベクトル形式をサポートする利点は何ですか。
  設問：According to the passage, what is the benefit of supporting different vector formats?
  A. It lets the system avoid compression entirely, so every operator reads plain arrays.
     システムが圧縮を完全に避けられるため、すべてのオペレータがそのままの配列を読み取る。
  B. It lets the system keep the same logical data in different physical layouts, possibly saving space.
     システムが同じ論理データを異なる物理的なレイアウトで保持でき、場合によっては容量を節約できる。
  C. It lets the system store Vectors of varying sizes, so operators avoid using a fixed size.
     システムが異なるサイズのVectorを格納できるため、オペレータは固定サイズを使わずに済む。
  D. It lets the system change the data type of each array while the query is running.
     クエリの実行中に、システムが各配列のデータ型を変更できる。
  根拠：段落 4「DuckDB supports different vector formats, which allow the system to store the same logical data with a different physical representation.」
  解説：段落 4 によると、複数のベクトル形式により、同じ論理データを異なる物理表現で保存でき、より圧縮された表現が可能になります。データ型の変更や可変サイズ、圧縮の排除については述べられていません。段落 2 ではオペレータは固定サイズのVectorで動作するとされています。

Q2（purpose）正解 A（検証モデル A）
  設問の和訳：著者は段落 8 で `'duckdb'` を使った SQL の例を挙げていますが、それはなぜですか。
  設問：Why does the author include the SQL example with `'duckdb'` in paragraph 8?
  A. It shows a case where one repeated value would otherwise be copied for every row.
     繰り返される1つの値が、そのままでは行ごとにコピーされてしまう場合を示している。
  B. It shows a case where a constant vector is slower than a flat vector.
     定数ベクトルがフラットベクトルより遅くなる場合を示している。
  C. It shows a case where each row must hold a different value in a flat vector.
     フラットベクトルでは各行が異なる値を保持しなければならない場合を示している。
  D. It shows a case where the default vector size must be raised above 2048 tuples.
     デフォルトのベクトルサイズを2048タプルより大きくしなければならない場合を示している。
  根拠：段落 8「In a flat vector, we would have to duplicate the literal 'duckdb' once for every row.」
  解説：段落 8 では、文字列リテラル 'duckdb' がすべての行で同じ値であり、フラットベクトルでは行ごとに複製が必要になる一方、定数ベクトルなら一度だけ保存すればよいと説明しています。したがって、繰り返される値の例として示されています。各行が異なる値を持つ、サイズを変更する、定数ベクトルが遅いといった内容は述べられていません。

Q3（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 5 の「contiguous」に最も近い意味はどれですか。
  設問：The word "contiguous" in paragraph 5 is closest in meaning to ...
  A. converted into a single value shared by all rows
  B. compressed using a method chosen for each value
  C. stored in memory as neighboring elements without gaps
  D. split into several smaller arrays across the system
  根拠：段落 5「Flat vectors are physically stored as a contiguous array, this is the standard uncompressed vector format.」
  解説：「contiguous array」は、要素が隙間なく連続して並んだ配列を指します。フラットベクトルは標準的な非圧縮形式なので、圧縮や複数配列への分割、単一値への変換は当てはまりません。

---- 本文の和訳 ----
(1) `Vector` は、実行中にメモリ上のデータを格納するために使われるコンテナ形式です。`DataChunk` は Vector の集合で、たとえば `PhysicalProjection` オペレータでカラムのリストを表現するために使われます。
### データフロー
(2) DuckDB はベクトル化されたクエリ実行モデルを採用しています。DuckDB のすべてのオペレータは、固定サイズの Vector を扱うように最適化されています。
(3) この固定サイズは、コード内では一般に `STANDARD_VECTOR_SIZE` と呼ばれます。`STANDARD_VECTOR_SIZE` のデフォルトは 2048 タプルです。
### Vector の形式
(4) Vector は論理的には、単一の型のデータを含む配列を表します。DuckDB はさまざまなベクトル形式をサポートしており、これによりシステムは同じ論理データを異なる物理的表現で格納できます。これにより、より圧縮された表現が可能になり、場合によってはシステム全体で圧縮された状態のまま実行することもできます。サポートされているベクトル形式を、以下で順に説明します。
### フラットベクトル
(5) フラットベクトルは物理的には連続した配列として格納されます。これは標準的な非圧縮のベクトル形式です。フラットベクトルでは、論理的表現と物理的表現は同一です。
### 定数ベクトル
(6) 定数ベクトルは、物理的には単一の定数値として格納されます。
(7) 定数ベクトルは、データ要素が繰り返される場合に便利です。たとえば、関数呼び出しにおける定数式の結果を表現するとき、定数ベクトルを使えば値を一度だけ保存すれば済みます。
(8) `duckdb` は文字列リテラルなので、そのリテラルの値はすべての行で同じです。フラットベクトルでは、リテラル 'duckdb' を行ごとに1回ずつ複製しなければなりません。定数ベクトルなら、リテラルを一度だけ保存すれば済みます。
(9) 定数ベクトルは、定数圧縮から展開する際にストレージによっても出力されます。

---- 用語集 ----
  - container format（段落 1）：データを格納するための入れ物となる形式
  - for instance（段落 1）：例えば
  - vectorized（段落 2）：ベクトル化された(複数の値をまとめて処理する)
  - optimized（段落 2）：最適化された
  - referred to（段落 3）：〜と呼ばれる、言及される
  - logically（段落 4）：論理的に(見かけ上のデータ構造として)
  - physical representation（段落 4）：物理的な表現(メモリ上での実際の格納形式)
  - compressed（段落 4）：圧縮された
  - potentially（段落 4）：場合によっては、潜在的に
  - throughout（段落 4）：〜の至る所で、〜全体にわたって
  - contiguous（段落 5）：連続した、隣接した
  - identical（段落 5）：同一の
  - repeated（段落 7）：繰り返される
  - string literal（段落 8）：文字列リテラル
  - duplicate（段落 8）：複製する
  - emitted（段落 9）：出力される、生成される
  - decompressing（段落 9）：展開する、解凍する


========== 問題 3520：Dictionary Vectors（Normal・197 語）==========

Q1（detail）正解 A（検証モデル A）
  設問の和訳：本文によると、ベクトル型のあらゆる組み合わせに特化したコードを書くのが現実的でないのはなぜですか。
  設問：According to the passage, why is it unrealistic to write specialized code for every vector type combination?
  A. Because the number of vector-type combinations grows too large to handle
     ベクトル型の組み合わせの数が多くなりすぎて扱えないから
  B. Because sequence vectors need a different offset for every function
     シーケンスベクトルは関数ごとに異なるオフセットが必要だから
  C. Because constant vectors cannot be used as function parameters at all
     定数ベクトルは関数のパラメータとしてまったく使えないから
  D. Because dictionary vectors can only be read by the storage layer
     辞書ベクトルはストレージ層でしか読み取れないから
  根拠：段落 6「But writing specialized code for every combination of vector types for every function is unfeasible due to the combinatorial explosion of possibilities.」
  解説：段落 6 によると、すべての関数についてベクトル型のあらゆる組み合わせに特化したコードを書くのは、組み合わせ爆発のため現実的ではありません。定数ベクトルが使えない、辞書ベクトルがストレージ層でしか読めない、シーケンスベクトルのオフセットが関数ごとに違うといった記述は本文にありません。

Q2（main_idea）正解 C（検証モデル C）
  設問の和訳：UnifiedVectorFormat の主な目的は何ですか。
  設問：What is the main purpose of the UnifiedVectorFormat?
  A. It converts every vector into a constant vector before a function runs.
     関数の実行前にすべてのベクトルを定数ベクトルに変換する。
  B. It compresses vector data so queries can run with less memory.
     ベクトルデータを圧縮し、より少ないメモリでクエリを実行できるようにする。
  C. It gives one generic way to read any vector, whatever its type.
     型に関係なく、どのベクトルも読める汎用的な方法を提供する。
  D. It stores each vector as a child vector and a selection vector.
     各ベクトルを子ベクトルと選択ベクトルとして格納する。
  根拠：段落 7「This format essentially acts as a generic view over the contents of the Vector.」
  解説：段落 7 では、UnifiedVectorFormat は Vector の内容に対する汎用的なビューとして働き、どの型の Vector もこの形式に変換できると説明されています。すべてを定数ベクトルにするとは書かれていません。子ベクトルと選択ベクトルは辞書ベクトルの格納方法で、圧縮によるメモリ削減の話でもありません。

Q3（vocabulary）正解 D（検証モデル D）
  設問の和訳：段落 2 の「emitted」に最も近い意味はどれですか。
  設問：The word "emitted" in paragraph 2 is closest in meaning to ...
  A. copied to disk
  B. sorted by index
  C. deleted permanently
  D. created as output
  根拠：段落 2「Dictionary vectors are emitted by the storage when decompressing from dictionary compression.」
  解説：「emitted」はここでは、ストレージが辞書ベクトルを出力・生成するという意味です。削除、ディスクへのコピー、インデックス順の並べ替えを表す文脈ではありません。

---- 本文の和訳 ----
### 辞書ベクトル
(1) 辞書ベクトルは、子ベクトルと、その子ベクトルへのインデックスを含む選択ベクトルとして物理的に格納されます。
(2) 辞書ベクトルは、辞書圧縮から展開する際にストレージによって出力されます。
(3) 辞書圧縮された列セグメントをデシリアライズする際、クエリ実行中もデータを圧縮したまま保持できるように、これを辞書ベクトルに格納します。
### シーケンスベクトル
(4) シーケンスベクトルは、オフセットと増分値として物理的に格納されます。
(5) シーケンスベクトルは、増分数列を効率的に格納するのに便利です。一般に、行識別子に対して出力されます。
### 統一ベクトルフォーマット
(6) これらの異なるベクトル形式の特性は最適化に非常に役立ちます。たとえば、関数のすべてのパラメータが定数であるようなシナリオを考えてみてください。その場合、結果を一度だけ計算して定数ベクトルを出力できます。しかし、すべての関数について、ベクトル型のあらゆる組み合わせに特化したコードを書くのは、組み合わせ爆発のため現実的ではありません。
(7) このようにする代わりに、型に関係なくベクトルを汎用的に使いたい場合は、UnifiedVectorFormat を使用できます。このフォーマットは、本質的には Vector の内容に対する汎用的なビューとして機能します。あらゆる型の Vector がこのフォーマットに変換できます。

---- 用語集 ----
  - physically stored（段落 1）：物理的に(実際のメモリ上の表現として)格納される
  - selection vector（段落 1）：選択ベクトル(子ベクトルの要素を指すインデックスの配列)
  - emitted（段落 2）：出力される、生成される
  - decompressing（段落 2）：圧縮されたデータを展開する
  - deserializing（段落 3）：直列化されたデータをオブジェクトやメモリ上の形式に復元する
  - column segment（段落 3）：列セグメント(列データを区切った単位)
  - query execution（段落 3）：クエリの実行
  - offset（段落 4）：オフセット(開始位置・初期値)
  - increment（段落 4）：増分
  - incremental sequences（段落 5）：一定の増分で増えていく数列
  - row identifiers（段落 5）：行を識別するID
  - specialized（段落 6）：特定の場合に特化した
  - unfeasible（段落 6）：実行不可能な、現実的でない
  - combinatorial explosion（段落 6）：組み合わせ爆発
  - generically（段落 7）：型を特定せず汎用的に
  - regardless of（段落 7）：〜に関係なく
  - essentially（段落 7）：本質的には、基本的に


========== 問題 3877：Geometry Statistics（Hard・235 語）==========

Q1（detail）正解 C（検証モデル C）
  設問の和訳：本文によると、現時点で `WHERE` 句の中でジオメトリ統計の恩恵を受けられるのは次のうちどれですか。
  設問：According to the passage, which of the following can currently benefit from geometry statistics in a `WHERE` clause?
  A. The `ST_Intersects` function, which tests whether two geometries intersect
     `ST_Intersects` 関数。2つのジオメトリが交差しているかどうかを調べる。
  B. The `stats()` function, which reports the extent of a column
     `stats()` 関数。列の範囲を報告する。
  C. The `&&` operator, which compares the extents of two geometries
     `&&` 演算子。2つのジオメトリの範囲を比較する。
  D. The `ST_Distance` function, which measures the gap between two geometries
     `ST_Distance` 関数。2つのジオメトリの間の距離を測る。
  根拠：段落 4「can take advantage of geometry statistics when used in a `WHERE` clause」
  解説：段落 4 によると、現時点で `WHERE` 句の中でジオメトリ統計を活用できるのは `&&` 演算子だけです。`ST_Intersects` や `ST_Distance` は今後対応を追加する予定の関数として挙げられているだけで、まだ対応していません。`stats()` は統計を確認するための関数であり、統計を利用して最適化するものではありません。

Q2（vocabulary）正解 D（検証モデル D）
  設問の和訳：段落 4 の「take advantage of」に最も近い意味はどれですか。
  設問：The phrase "take advantage of" in paragraph 4 is closest in meaning to ...
  A. take the place of
  B. be slowed down by
  C. be unaware of
  D. make use of
  根拠：段落 4「can take advantage of geometry statistics when used in a `WHERE` clause」
  解説：「take advantage of」はここでは「〜を活用する」という意味で、「make use of」が最も近いです。統計を使ってクエリを最適化できる、という文脈です。「take the place of」(〜の代わりになる)・「be slowed down by」(〜で遅くなる)・「be unaware of」(〜を知らない)は、統計を使って最適化するという文脈に合いません。

Q3（inference）正解 B（検証モデル B）
  設問の和訳：v1.5 より古いストレージバージョンで保存されたデータについて、何が推測できますか。
  設問：What can be inferred about data stored with a storage version older than v1.5?
  A. Its bounding boxes are recomputed for every query, which makes spatial filtering faster
     バウンディングボックスがクエリのたびに再計算されるため、空間フィルタリングが速くなる。
  B. Its row groups must be assumed to hold any geometry, so none can be skipped
     行グループにはどんなジオメトリでも含まれうると見なす必要があり、そのためスキップできるものはない。
  C. Its geometry types are all marked as absent, so queries on them return no rows
     ジオメトリ型がすべて存在しないものとして印が付けられるため、それらに対するクエリは行を返さない。
  D. Its geometry columns are rejected at checkpoint time, so the data cannot be saved
     ジオメトリ列はチェックポイント時に拒否されるため、データを保存できない。
  根拠：段落 5「the bounding box will be set to an infinitely large bounding box and all geometry types and vertex dimensions will be marked as maybe present」
  解説：段落 5 によると、古いストレージバージョンでは統計が「unknown」になり、バウンディングボックスは無限に大きく、すべてのジオメトリ型と頂点の次元は「存在するかもしれない」と記録されます。つまりどの行グループも何を含むか分からないため、スキップできず、最適化も行えません。再計算で高速化されるという記述はなく、列が拒否されるとも書かれていません。型が「存在しない」と記録されるのではなく「存在するかもしれない」と記録されるので、行を返さなくなるわけでもありません。

---- 本文の和訳 ----
### ジオメトリ統計
(1) `GEOMETRY` 列には、ジオメトリ固有の統計が含まれます。この統計は、各行グループ内のジオメトリのバウンディングボックスに加えて、その行グループに存在するジオメトリ型と頂点の次元の集合を追跡します。
(2) 列の統計は、`stats()` 関数を使って確認できます。
(3) これらの統計は、クエリオプティマイザが利用できます。クエリが必要とするジオメトリ型や頂点の次元に一致しない行グループをスキップしたり、行グループ内のジオメトリのバウンディングボックスがクエリのジオメトリのバウンディングボックスと重なるかどうかを先に調べて、空間述語を高速化したりできます。
(4) 現時点では、あるジオメトリのバウンディングボックスが別のジオメトリのバウンディングボックスと交差するかどうかを調べるために使われる `&&` 演算子だけが、`WHERE` 句で使われたときにジオメトリ統計を活用できます。`spatial` 拡張機能の `ST_Intersects` や `ST_Distance` などの関数にも、統計に基づく最適化のサポートを追加する作業が進行中です。
(5) ジオメトリ統計を永続化できるのはストレージバージョン v1.5 以降のみです。そのため、古いストレージバージョンを使っている場合、チェックポイント時にジオメトリ統計は「unknown」の統計になります。言い換えると、バウンディングボックスは無限に大きなバウンディングボックスに設定され、すべてのジオメトリ型と頂点の次元が「存在するかもしれない」と記録されます。これは、実行エンジンがジオメトリ統計に基づく最適化を一切行えなくなることを意味します。

---- 用語集 ----
  - bounding box（段落 1）：バウンディングボックス(図形を囲む最小の長方形・直方体)
  - row group（段落 1）：行グループ(列指向ファイル形式で行をまとめた単位)
  - vertex（段落 1）：頂点(図形を構成する点)
  - inspect（段落 2）：調べる、確認する
  - query optimizer（段落 3）：クエリオプティマイザ(クエリの実行方法を最適化する仕組み)
  - speed up（段落 3）：高速化する
  - spatial predicates（段落 3）：空間述語(図形同士の位置関係を判定する条件)
  - overlaps（段落 3）：重なる
  - intersects（段落 4）：交差する、重なり合う
  - take advantage of（段落 4）：〜を活用する、〜の恩恵を受ける
  - ongoing（段落 4）：進行中の
  - Persisting（段落 5）：永続化する(保存して残す)
  - turn into（段落 5）：〜に変わる
  - checkpointing（段落 5）：チェックポイント処理を行う(メモリ上の変更をディスクに書き出す)
  - In other words（段落 5）：言い換えると
  - infinitely（段落 5）：無限に
  - execution engine（段落 5）：実行エンジン(クエリを実際に処理する部分)


========== 問題 3883：Fixed-Width Integer Types（Normal・288 語）==========

Q1（detail）正解 B（検証モデル B）
  設問の和訳：段落 2 によると、`UINT16` のような符号なしエイリアスの数字は何を示していますか。
  設問：According to paragraph 2, what do the numbers in unsigned aliases such as `UINT16` indicate?
  A. They show the size in bytes, a habit inherited from PostgreSQL naming.
     サイズをバイト単位で示しており、これは PostgreSQL の命名から受け継いだ習慣である。
  B. They show the width in bits, as is customary in C and C++ code.
     C や C++ のコードで慣例となっているとおり、ビット幅を示している。
  C. They show how many decimal digits a value of that type can hold.
     その型の値が保持できる10進数の桁数を示している。
  D. They show the order of the types from the smallest range to the largest.
     範囲の最も小さい型から最も大きい型への順序を示している。
  根拠：段落 2「indicate their size in bits following the C/C++ convention」
  解説：段落 2 によると、符号なしのエイリアス(`UINT8`、`UINT16` など)の数字は C/C++ の慣習に従ってビット単位のサイズを表します。バイト単位で示すのは PostgreSQL 由来の符号付きエイリアス(`INT1`、`INT2` など)の方なので、「バイト単位」という選択肢は誤りです。10進数の桁数や型の順序を示すという記述は本文にありません。

Q2（vocabulary）正解 B（検証モデル B）
  設問の和訳：段落 3 の「at a premium」に最も近い意味はどれですか。
  設問：The phrase "at a premium" in paragraph 3 is closest in meaning to ...
  A. reserved for important data
  B. scarce and therefore valuable
  C. offered at an extra price
  D. shared among several tables
  根拠：段落 3「The `SMALLINT` type is generally only used if disk space is at a premium.」
  解説：「at a premium」は、ここでは「不足していて貴重である」という意味です。ディスク容量が限られているときにだけ `SMALLINT` を使う、という文脈に合います。「追加料金で提供される」は premium の別の意味に引きずられた誤りで、他の選択肢は本文の内容と関係がありません。

Q3（detail）正解 B（検証モデル B）
  設問の和訳：段落 5 は `BIGNUM` について何と述べていますか。
  設問：What does paragraph 5 say about `BIGNUM`?
  A. Its largest value occupies about 8 kilobytes when stored in a single column.
     最大の値は、1つの列に格納すると約8キロバイトを占める。
  B. Its range of values is bounded, in contrast to similar integer features elsewhere.
     他のシステムにある同種の整数機能とは対照的に、値の範囲に限りがある。
  C. It stores only positive numbers because it has no bit for the sign.
     符号を表すビットがないため、正の数しか格納できない。
  D. It has no upper limit on size, unlike fixed-width types such as `HUGEINT`.
     `HUGEINT` のような固定幅の型とは違い、サイズに上限がない。
  根拠：段落 5「there are limits to `BIGNUM`」
  解説：段落 5 は、他のシステムの可変長整数の実装とは異なり `BIGNUM` には限界があると述べ、表現できる最大値と最小値は約 `±4.27e20201778` だとしています。上限がないという選択肢は本文と逆です。最大値のサイズは約8キロバイトではなく8メガバイトです。符号ビットについては段落 4 で、サイズとともに格納されると説明されているので、符号を表すビットがないという選択肢も誤りです。

---- 本文の和訳 ----
### 固定幅整数型
(1) `TINYINT`、`SMALLINT`、`INTEGER`、`BIGINT`、`HUGEINT` の各型は、小数部分を持たない数、つまり整数をさまざまな範囲で格納します。許可された範囲外の値を格納しようとするとエラーになります。`UTINYINT`、`USMALLINT`、`UINTEGER`、`UBIGINT`、`UHUGEINT` の各型は、符号なしの整数を格納します。負の数や許可された範囲外の値を格納しようとすると、エラーになります。
(2) `INT8` は64ビット整数であり、8ビットの符号なし整数である `UINT8` に対応する符号付き型ではありません。符号付き整数の型エイリアス `INT1`、`INT2`、`INT4`、`INT8` は PostgreSQL から受け継がれたもので、これらの名前の数字はバイト単位のサイズを表します。一方、対応する符号なし整数の型エイリアス `UINT8`、`UINT16`、`UINT32`、`UINT64` は、C/C++ の慣習に従ってビット単位のサイズを表します。
(3) integer 型は、範囲、格納サイズ、パフォーマンスの最適なバランスを備えているため、一般的な選択肢です。`SMALLINT` 型は、ディスク容量が貴重な場合にのみ使われるのが普通です。`BIGINT` 型と `HUGEINT` 型は、整数型の範囲では足りない場合に使うよう設計されています。
### 可変長整数
(4) これまでに挙げた整数型には、最小値から最大値までのどの数も同じ格納サイズになるという共通点があります。`UTINYINT` は1バイト、`SMALLINT` は2バイト、といった具合です。しかし、`HUGEINT` がサポートする範囲よりもさらに大きな数が必要になることもあります。そのような場合には `BIGNUM` 型を使えます。この型は、他の整数型と同様の方法で正の数を格納しますが、必要なサイズと符号ビットを格納するために追加で3バイトを使います。10進数で `N` 桁の数は、`BIGNUM` に格納するとおよそ `0.415 * N + 3` バイトを必要とします。
(5) 他のシステムにある可変長整数の実装とは異なり、`BIGNUM` には限界があります。表現可能な最大値と最小値は、おおよそ `±4.27e20201778` です。これは10進数で20,201,779桁の数であり、そのような数を1つ格納するには8メガバイトが必要です。

---- 用語集 ----
  - whole numbers（段落 1）：整数(小数部分を持たない数)
  - fractional components（段落 1）：小数部分
  - result in（段落 1）：(結果として)〜を引き起こす、〜になる
  - unsigned（段落 1）：符号なしの(負の値を持たない)
  - equivalent（段落 2）：対応するもの、同等のもの
  - aliases（段落 2）：別名(エイリアス)
  - inherited（段落 2）：(他のシステムから)受け継いだ
  - convention（段落 2）：慣習、決まった書き方
  - at a premium（段落 3）：不足していて貴重な
  - insufficient（段落 3）：不十分な
  - in common（段落 4）：共通して(have in common で「共通点を持つ」)
  - fashion（段落 4）：やり方、方法
  - sign bit（段落 4）：符号ビット(正負を表すビット)
  - approximately（段落 4）：おおよそ、約
  - representable（段落 5）：表現可能な


========== 問題 3944：Constraint Checking in `UPDATE` Statements（Normal・223 語）==========

Q1（main_idea）正解 C（検証モデル C）
  設問の和訳：この節の要点は何ですか。
  設問：What is the main point of this section?
  A. DuckDB's vector size of 2048 limits how many rows any single table can contain.
     DuckDBのベクターサイズ2048は、1つのテーブルが持てる行数を制限している。
  B. Updates on indexed columns are always done in place, so they never cause constraint errors.
     インデックス付きの列の更新は常にその場で行われるので、制約エラーは起きない。
  C. Some updates run as delete-then-insert, which can cause constraint errors that have workarounds.
     一部の更新は削除してから挿入する形で実行され、回避策のある制約エラーを引き起こすことがある。
  D. The same limitation exists in PostgreSQL, so DuckDB has no way to work around it.
     同じ制限が PostgreSQL にもあるので、DuckDB には回避する方法が無い。
  根拠：段落 1「`UPDATE` statements on indexed columns and columns that cannot be updated in place are transformed into a `DELETE` of the original row followed by an `INSERT` of the updated row.」
  解説：この節は、インデックス付きの列などへの `UPDATE` が `DELETE` と `INSERT` に書き換えられ、その結果、制約のチェックに制限が生じること、そして回避策があることを説明しています。2048 はチャンクの処理の単位で、テーブルの行数の上限ではありません。インデックス付きの列の更新は、その場ではなく `DELETE` と `INSERT` に書き換えられます（段落 1）。PostgreSQL にも同じ制限があるのは本文どおりですが、段落 6 で回避策が示されています。

Q2（detail）正解 B（検証モデル B）
  設問の和訳：本文によると、例の `UPDATE` が制約違反を起こすのはなぜですか。
  設問：According to the passage, why does the example `UPDATE` throw a constraint violation?
  A. The table has no transaction, so earlier changes from the same statement are not visible.
     テーブルにトランザクションがないため、同じ文による先の変更が見えない。
  B. Rows are handled in chunks, so the old row with the new key has not been deleted yet.
     行はチャンク単位で処理されるため、新しいキーを持つ古い行がまだ削除されていない。
  C. The `INSERT` runs before the `DELETE`, so the original row still exists when the new one is added.
     `INSERT` が `DELETE` より先に実行されるため、新しい行を追加する時点で元の行がまだ存在している。
  D. The `INTEGER` column cannot hold values greater than 2047, so larger keys are rejected as duplicates.
     `INTEGER` 列は2047より大きい値を保持できないため、大きなキーは重複として拒否される。
  根拠：段落 3「When updating `i = 2047` to `i = 2048`, we do not yet know that 2048 becomes 2049, and so forth.」
  解説：書き換えは2048行のチャンクごとに行われます。`i = 2047` を `i = 2048` に更新する時点では、次のチャンクにある2048の行はまだ見られておらず、更新(削除)されていないため、主キーの重複が起きます。`INSERT` が先に実行されるわけではなく、`DELETE` の後に `INSERT` が続きます。また `INTEGER` の範囲やトランザクションの有無は原因として述べられていません。

Q3（vocabulary）正解 D（検証モデル D）
  設問の和訳：段落 6 の「subsequent」に最も近い意味はどれですか。
  設問：The word "subsequent" in paragraph 6 is closest in meaning to ...
  A. alternative
  B. parallel
  C. optional
  D. following
  根拠：段落 6「Then, you can use that result in a subsequent `INSERT ...` statement, or potentially make use of DuckDB's `Appender` (if available in the client).」
  解説：「subsequent」は「その後の、続いて起こる」という意味で、「following」が最も近いです。`DELETE ... RETURNING ...` の結果を、その後に実行する `INSERT` 文で使う、という順番を表しています。「alternative」(代わりの)・「parallel」(並行する)・「optional」(任意の)は、先に DELETE、後に INSERT という順番を表さないので合いません。

---- 本文の和訳 ----
### `UPDATE` 文における制約チェック
(1) インデックス付きの列や、その場で更新できない列に対する `UPDATE` 文は、元の行の `DELETE` と、それに続く更新後の行の `INSERT` に変換されます。この書き換えは、影響を受ける列だけでなく行全体が書き直されるため、特に幅の広いテーブルでは性能に影響します。
(2) さらに、この書き換えによって `UPDATE` 文には次のような制約チェック上の制限が生じます。同じ制限は PostgreSQL など他の DBMS にも存在します。
(3) 以下の例では、行数が DuckDB の標準ベクターサイズ(デフォルトで2048)を超えている点に注意してください。`UPDATE` 文は `DELETE` とそれに続く `INSERT` に書き換えられます。この書き換えは、DuckDB の処理パイプラインを流れるデータのチャンク(2048行)ごとに行われます。`i = 2047` を `i = 2048` に更新する時点では、2048が2049になることなどはまだわかりません。そのチャンクをまだ見ていないからです。そのため、制約違反がスローされます。
(4) 回避策は、`UPDATE` を `DELETE ... RETURNING ...` とそれに続く `INSERT` に分割し、`DELETE` の結果を(一時的に)保存する追加のロジックを用意することです。すべての文は `BEGIN` によるトランザクション内で実行し、最後に `COMMIT` する必要があります。
(5) コマンドラインクライアントでは、次のようになります。
(6) 他のクライアントでは、`DELETE ... RETURNING ...` の結果を取得できる場合があります。その場合は、その結果を後続の `INSERT ...` 文で使うか、(クライアントで利用可能なら)DuckDB の `Appender` を使うこともできます。

---- 用語集 ----
  - in place（段落 1）：その場で、既存の位置のまま
  - followed by（段落 1）：その後に〜が続く
  - rewrite（段落 1）：(クエリの)書き換え
  - implications（段落 1）：影響、含み
  - particularly（段落 1）：特に
  - exceeds（段落 3）：〜を超える
  - chunk（段落 3）：まとまったデータの塊
  - and so forth（段落 3）：など、以下同様に
  - violation（段落 3）：違反
  - workaround（段落 4）：回避策
  - temporarily（段落 4）：一時的に
  - eventually（段落 4）：最終的に
  - fetch（段落 6）：(結果を)取得する
  - subsequent（段落 6）：後続の、次の
  - make use of（段落 6）：〜を利用する


========== 問題 4058：Statements（Easy・203 語）==========

Q1（detail）正解 A（検証モデル A）
  設問の和訳：本文によると、トランザクションをコミットすると何が起こりますか。
  設問：According to the passage, what happens when a transaction is committed?
  A. Other transactions can see its changes, and the data is saved to disk in persistent mode.
     他のトランザクションがその変更を見られるようになり、永続モードではデータがディスクに保存される。
  B. Other transactions can see its changes, but nothing is written to disk even in persistent mode.
     他のトランザクションはその変更を見られるが、永続モードでもディスクには何も書き込まれない。
  C. The changes stay hidden from other transactions, but they are written to disk in persistent mode.
     変更は他のトランザクションから見えないままだが、永続モードではディスクに書き込まれる。
  D. Its changes are discarded, and other transactions can see the previous data in persistent mode.
     変更は破棄され、永続モードでは他のトランザクションが以前のデータを見ることになる。
  根拠：段落 4「You can commit a transaction to make it visible to other transactions and to write it to persistent storage (if using DuckDB in persistent mode).」
  解説：段落 4 によると、コミットすると変更が他のトランザクションから見えるようになり、永続モードでは永続ストレージにも書き込まれます。変更が破棄されるのはロールバック(abort)のときです。「見えないまま」とする選択肢や「何も書き込まれない」とする選択肢は、この記述と矛盾します。

Q2（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 9 の「implicit」に最も近い意味はどれですか。
  設問：The word "implicit" in paragraph 9 is closest in meaning to ...
  A. created automatically without a transaction command
  B. hidden from all other concurrent transactions
  C. saved to disk after every single statement
  D. started by the user with a special command
  根拠：段落 9「they are executed within a single implicit transaction.」
  解説：「implicit」は「暗黙の」という意味で、ここでは、ユーザーがトランザクションの命令を書かなくても自動で作られるトランザクションを指します。「started by the user with a special command」(ユーザーが特別な命令で始める)は逆の意味です。「hidden from all other concurrent transactions」(他の同時のトランザクションから見えない)と「saved to disk after every single statement」(文ごとにディスクに保存される)は、見え方や保存の話で、この語の意味ではありません。

Q3（detail）正解 C（検証モデル C）
  設問の和訳：複数のSQL文がまとめて送信され、3番目の文が失敗しました。1番目の文はどうなりますか。
  設問：Several SQL statements are submitted together, and the third one fails. What happens to the first statement?
  A. It stays applied because it finished successfully before the failure.
     失敗の前に正常に完了しているため、適用されたままになる。
  B. It is committed permanently, and only the later statements are skipped.
     恒久的にコミットされ、後続の文だけがスキップされる。
  C. Its effects are reversed because the whole batch is undone.
     バッチ全体が取り消されるため、その効果も元に戻される。
  D. It is kept until the user runs `COMMIT` manually after the error.
     エラーの後、ユーザーが手動で `COMMIT` を実行するまで保持される。
  根拠：段落 9「If any statement fails, all preceding statements in the batch are rolled back.」
  解説：段落 9 によると、まとめて送られたSQL文のどれかが失敗すると、それより前の文はすべてロールバックされます。したがって、成功済みの文の効果も元に戻ります。成功していても残る、コミットされる、手動の `COMMIT` を待つといった選択肢は、本文の記述に反します。

---- 本文の和訳 ----
(1) DuckDB は ACID 準拠のデータベーストランザクションをサポートしています。トランザクションは分離性を提供します。つまり、トランザクションによる変更は、コミットされるまで並行して実行されている他のトランザクションからは見えません。また、トランザクションを中止(abort)することもでき、その場合はそれまでに行われた変更がすべて破棄されます。
### ステートメント
(2) DuckDB では、トランザクション管理のために次のステートメントが用意されています。
### トランザクションの開始
(3) トランザクションを開始するには、次を実行します。
### トランザクションのコミット
(4) トランザクションをコミットすると、その変更が他のトランザクションから見えるようになり、(DuckDB を永続モードで使用している場合は)永続ストレージにも書き込まれます。トランザクションをコミットするには、次を実行します。
(5) アクティブなトランザクションの中にいない場合、`COMMIT` ステートメントは失敗します。
### トランザクションのロールバック
(6) トランザクションを中止することができます。この操作はロールバックとも呼ばれ、そのトランザクションがデータベースに加えた変更をすべて破棄します。トランザクションを中止するには、次を実行します。
(7) 同じ動作をする abort コマンドを使うこともできます。
(8) アクティブなトランザクションの中にいない場合、`ROLLBACK` と `ABORT` のステートメントは失敗します。
### 複数ステートメントのトランザクション
(9) 複数のSQL文がまとめて送信された場合(たとえばセミコロンで区切られている場合)、それらは単一の暗黙のトランザクション内で実行されます。いずれかの文が失敗すると、バッチ内のそれより前の文はすべてロールバックされます。これは、`COPY FROM DATABASE` のように、内部で複数の操作に分解される `PRAGMA` コマンドにも当てはまります。

---- 用語集 ----
  - isolation（段落 1）：分離性、隔離(トランザクションが互いの変更から切り離されること)
  - concurrent（段落 1）：同時に実行される、並行の
  - committed（段落 1）：コミットされる(変更が確定される)
  - aborted（段落 1）：中止される、破棄される
  - discards（段落 1）：破棄する、捨てる
  - so far（段落 1）：これまでに、現時点まで
  - persistent storage（段落 4）：永続ストレージ(電源を切ってもデータが残る保存領域)
  - rolling back（段落 6）：ロールバックする、変更を元の状態に戻す
  - implicit（段落 9）：暗黙の、明示的に指定されなくても自動的に行われる
  - preceding（段落 9）：先行する、前にある
  - batch（段落 9）：まとめて送られる一連の処理、バッチ
  - decompose into（段落 9）：〜に分解される


========== 問題 3480：Connecting（Normal・242 語）==========

Q1（detail）正解 B（検証モデル B）
  設問の和訳：段落 2 によると、DuckDB の ODBC ドライバーの接続文字列について正しいものはどれですか。
  設問：According to paragraph 2, what is true about the connection string in DuckDB's ODBC driver?
  A. It is a comma-separated list, and DuckDB ignores the DSN in it.
     カンマ区切りのリストで、DuckDB はその中の DSN を無視する。
  B. It holds key-value pairs, but DuckDB currently reads only the DSN from it.
     キーと値のペアを持つが、DuckDB は今はその中の DSN だけを読む。
  C. It is the only way to connect, and it must contain a full set of parameters.
     接続する唯一の方法で、パラメータをすべてそろえて含める必要がある。
  D. It is used only with a DSN, and DuckDB reads every key-value pair in it.
     DSN と一緒にだけ使われ、DuckDB はその中のキーと値のペアをすべて読む。
  根拠：段落 2「It is formatted as a semicolon separated list of key-value pairs, however DuckDB currently only utilizes the DSN and ignores the rest of the parameters.」
  解説：段落 2 によると、接続文字列はセミコロン区切りのキーと値のペアのリストで、DuckDB は今は DSN だけを使い、残りのパラメータは無視します。カンマ区切りで DSN を無視するという選択肢と、ペアをすべて読むという選択肢は、この説明と逆です。接続文字列が唯一の方法という記述もなく、`SQLConnect` で DSN を使う方法もあります。

Q2（purpose）正解 D（検証モデル D）
  設問の和訳：著者はなぜ `SQLGetDiagRec` 関数に言及していますか。
  設問：Why does the author mention the `SQLGetDiagRec` function?
  A. to close the connection once database operations are finished
     データベース操作が終わった後に接続を閉じるため
  B. to tell the application which handle to allocate first
     どのハンドルを最初に確保すべきかをアプリケーションに伝えるため
  C. to check whether a connection string is formatted correctly
     接続文字列が正しく書式化されているかを確認するため
  D. to get the details of an error after a function fails
     関数が失敗した後にエラーの詳細情報を取得するため
  根拠：段落 4「When unsuccessful, the application can then use the `SQLGetDiagRec` function to retrieve the error information.」
  解説：段落 4 で、関数が失敗した場合にアプリケーションは `SQLGetDiagRec` を使ってエラー情報を取得できると述べられています。ハンドルの確保順序、接続文字列の検証、接続の終了については、この関数の役割として書かれていません。

Q3（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 4 の「represents」に最も近い意味はどれですか。
  設問：The word "represents" in paragraph 4 is closest in meaning to ...
  A. hides
  B. stores
  C. shows
  D. deletes
  根拠：段落 4「All functions in ODBC return a code which represents the success or failure of the function.」
  解説：「represents」はここでは、コードが関数の成功または失敗を「表す、示す」という意味です。本文ではコードが結果を示すものとして使われており、隠す・保存する・削除するという意味ではありません。

---- 本文の和訳 ----
### 接続
(1) 最初のステップは、アプリケーションがデータベース操作を実行できるように、データソースに接続することです。まずアプリケーションは環境ハンドルを確保し、次に接続ハンドルを確保する必要があります。その後、接続ハンドルを使ってデータソースに接続します。データソースへの接続に使える関数は `SQLDriverConnect` と `SQLConnect` の2つです。前者は接続文字列を使ってデータソースに接続するときに使い、後者は DSN を使ってデータソースに接続するときに使います。
### 接続文字列
(2) 接続文字列とは、データソースへの接続に必要な情報を含む文字列です。セミコロン区切りのキーと値のペアのリストとして書式化されていますが、DuckDB は現在 DSN のみを使用し、それ以外のパラメータは無視します。
### DSN
(3) DSN(Data Source Name)は、データベースを識別する文字列です。ファイルパス、URL、データベース名のいずれでもかまいません。たとえば、`C:\Users\me\duckdb.db` と `DuckDB` はどちらも有効な DSN です。DSN の詳細については、SQL Server ドキュメントの「Choosing a Data Source or Driver」ページを参照してください。
### エラー処理と診断
(4) ODBC のすべての関数は、その関数の成功または失敗を表すコードを返します。そのため、アプリケーションは各関数呼び出しの戻りコードを確認するだけで成功したかどうかを判断でき、エラー処理が簡単になります。失敗した場合は、アプリケーションは `SQLGetDiagRec` 関数を使ってエラー情報を取得できます。

---- 用語集 ----
  - connect to（段落 1）：〜に接続する
  - perform（段落 1）：(処理・操作を)実行する
  - allocate（段落 1）：(メモリやリソースを)割り当てる、確保する
  - handle（段落 1）：ハンドル(リソースを参照するための識別子)
  - The former（段落 1）：前者
  - the latter（段落 1）：後者
  - semicolon（段落 2）：セミコロン(;)
  - key-value pairs（段落 2）：キーと値のペア
  - utilizes（段落 2）：利用する、使用する
  - ignores（段落 2）：無視する
  - identifies（段落 3）：(一意に)識別する、特定する
  - can be found on（段落 3）：〜に載っている、見つかる
  - represents（段落 4）：表す、示す
  - retrieve（段落 4）：取得する、取り出す


========== 問題 3514：SQL Statement（Normal・226 語）==========

Q1（main_idea）正解 B（検証モデル B）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. It describes how the catalog stores tables and columns before a query is parsed.
     クエリがパースされる前に、カタログがテーブルや列をどのように保存するかを説明している。
  B. It outlines the stages that turn a SQL statement into an optimized query plan.
     SQL文が最適化されたクエリプランになるまでの各段階を概説している。
  C. It explains how a single SQL string is split into several separate queries for execution.
     1つのSQL文字列が実行のために複数の独立したクエリに分割される仕組みを説明している。
  D. It compares the DPhyp algorithm with other join ordering methods used in query engines.
     DPhypアルゴリズムを、クエリエンジンで使われる他の結合順序の手法と比較している。
  根拠：段落 12「After the logical planner has created the logical query tree, the optimizers are run over that query tree to create an optimized query plan.」
  解説：この文章は、バインダー、論理プランナー、オプティマイザという段階を順に紹介し、SQL文が最適化されたクエリプランになるまでの流れを説明しています。複数のクエリへの分割は冒頭で軽く触れられるだけで主題ではありません。DPhypは結合順序最適化の一例として挙がっているだけで、他手法との比較はありません。カタログは名前解決に使われると書かれているだけで、保存方法の説明はありません。

Q2（detail）正解 B（検証モデル B）
  設問の和訳：この文章によると、Filter Pushdown はクエリプランのどの部分を取り除きますか。
  設問：According to the passage, which parts of a query plan does Filter Pushdown remove?
  A. Subtrees that contain only constant expressions are folded into a single simple node.
     定数式だけを含む部分木は、1つの単純なノードに畳み込まれる。
  B. Parts of the plan that cannot return rows because a filter is always false are removed.
     フィルターが常に偽になるため行を返せないプランの部分は、取り除かれる。
  C. Subtrees that join more than two tables are reordered using dynamic programming first.
     3つ以上のテーブルを結合する部分木は、まず動的計画法で並べ替えられる。
  D. Subtrees that duplicate equivalency sets are removed to reduce memory use during planning.
     等価集合を複製している部分木は、プランニング中のメモリ使用量を減らすために取り除かれる。
  根拠：段落 14「Also prunes subtrees that are guaranteed to be empty (because of filters that statically evaluate to false).」
  解説：段階「Filter Pushdown」は、静的に偽と評価されるフィルターのために空であることが保証された部分木を枝刈りします。つまり、行を返せないプランの部分が取り除かれます。等価集合に対して行われるのはフィルターの複製であり、部分木の削除理由ではありません。定数の畳み込みは Expression Rewriter の役割です。動的計画法による並べ替えは Join Order Optimizer の役割です。

Q3（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 14 の「prunes」に最も近い意味はどれですか。
  設問：The word "prunes" in paragraph 14 is closest in meaning to ...
  A. copies
  B. reorders
  C. removes
  D. rewrites
  根拠：段落 14「Also prunes subtrees that are guaranteed to be empty (because of filters that statically evaluate to false).」
  解説：「prunes」は木の枝を切り落とすことから、不要な部分を「取り除く」という意味で、「removes」が最も近いです。段落 14 では、空だと分かっている部分木をプランから取り除く、という意味で使われています。空の部分木を「copies」(複製する)・「reorders」(並べ替える)・「rewrites」(書き換える)としても、空であることが保証されている理由（フィルターが常に偽になる）と結び付かず、文脈に合いません。

---- 本文の和訳 ----
### SQL Statement
(1) SQLStatement は完全なSQL文を表します。SQL Statement の type は、その文がどの種類かを表します(例:`StatementType::SELECT` は `SELECT` 文を表します)。元のクエリ文字列に複数のクエリが含まれている場合、1つのSQL文字列が複数のSQL文に変換されることがあります。
### バインダー
(2) バインダーは、すべてのノードを、対応するバインド済みのノードに変換します。バインダーの段階では次のことが行われます。
(3) テーブルと列がカタログを使って解決される
(4) 型が解決される
(5) 集約関数やウィンドウ関数が抽出される
(6) 次の変換が行われます。
(7) SQLStatement → `BoundStatement`
(8) QueryNode → `BoundQueryNode`
(9) TableRef → `BoundTableRef`
(10) ParsedExpression → `Expression`
### 論理プランナー
(11) 論理プランナーは、バインド済みの文から `LogicalOperator` ノードを作成します。この段階で、実際の論理クエリツリーが作られます。
### オプティマイザ
(12) 論理プランナーが論理クエリツリーを作成した後、そのクエリツリーに対してオプティマイザが実行され、最適化されたクエリプランが作られます。次のクエリオプティマイザが実行されます。
(13) Expression Rewriter:式を単純化し、定数畳み込みを行います。
(14) Filter Pushdown:フィルターをクエリプランの下方へ押し下げ、等価集合に対してフィルターを複製します。また、静的に偽と評価されるフィルターによって空であることが保証された部分木も枝刈りします。
(15) Join Order Optimizer:動的計画法を使って結合の順序を並べ替えます。具体的には、論文 Dynamic Programming Strikes Back に載っている `DPhyp` アルゴリズムが使われます。
(16) Common Sub Expressions:射影ノードとフィルターノードから共通の部分式を抽出し、不要な重複実行を防ぎます。
(17) In Clause Rewriter:大きな静的 IN 句を MARK 結合または INNER 結合に書き換えます。

---- 用語集 ----
  - bound（段落 2）：バインド済みの(名前や型が解決された状態の)
  - equivalents（段落 2）：対応するもの、同等物
  - resolved（段落 3）：解決される(名前が実体に結び付けられる)
  - catalog（段落 3）：カタログ(テーブルや列などのメタデータを管理する情報)
  - extracted（段落 5）：抽出される、取り出される
  - planner（段落 11）：プランナー(実行計画を作る部分)
  - Simplifies（段落 13）：単純化する
  - constant folding（段落 13）：定数畳み込み(定数だけの式をあらかじめ計算しておくこと)
  - duplicates（段落 14）：複製する
  - equivalency sets（段落 14）：等価集合(等しいと分かっている値や列の集まり)
  - prunes（段落 14）：不要な部分を取り除く、枝刈りする
  - subtrees（段落 14）：部分木
  - statically（段落 14）：静的に(実行前に分かる情報だけで)
  - Reorders（段落 15）：順序を並べ替える
  - dynamic programming（段落 15）：動的計画法
  - subexpressions（段落 16）：部分式
  - Rewrites（段落 17）：書き換える


========== 問題 3583：Why do you pull rather than push?（Easy・205 語）==========

Q1（detail）正解 A（検証モデル A）
  設問の和訳：本文によると、HTTP経由でメトリクスをプルすることの利点はどれですか。
  設問：According to the passage, which is an advantage of pulling metrics over HTTP?
  A. It is easier to tell whether a monitored target has stopped working.
     監視対象が停止しているかどうかを判断しやすい。
  B. It works only when the target has a web browser installed.
     対象にWebブラウザがインストールされている場合にのみ動作する。
  C. It uses less network traffic than pushing metrics does.
     メトリクスをプッシュするよりもネットワークトラフィックが少ない。
  D. It removes the need for any separate monitoring instance.
     別の監視インスタンスがまったく不要になる。
  根拠：段落 3「You can more easily and reliably tell if a target is down.」
  解説：段落 3 に、対象がダウンしているかどうかをより簡単かつ確実に判断できるとあります。ネットワークトラフィックの量には触れておらず、また段落 2 では必要に応じて追加の監視インスタンスを起動できるとあるので、インスタンス不要というのは誤りです。Webブラウザは対象の状態を手動で確認するために使うだけで、対象側にインストールが必要という記述はありません。

Q2（main_idea）正解 C（検証モデル C）
  設問の和訳：本文はPrometheusの目的についてどう述べていますか。
  設問：What does the passage say about the purpose of Prometheus?
  A. It is mainly an event logging system with limited support for metrics.
     主にイベントログシステムであり、メトリクスのサポートは限定的である。
  B. It is designed to store application logs in a format similar to OpenSearch.
     OpenSearchに似た形式でアプリケーションログを保存するよう設計されている。
  C. It is meant to collect and process metrics, not to record event logs.
     メトリクスを収集・処理するためのものであり、イベントログを記録するためのものではない。
  D. It is a replacement for Grafana Loki when logs must be searched.
     ログを検索する必要がある場合に、Grafana Lokiの代わりになる。
  根拠：段落 8「Prometheus is a system to collect and process metrics, not an event logging system.」
  解説：段落 8 で、Prometheusはメトリクスを収集・処理するシステムであり、イベントログのシステムではないと明言されています。段落 7 ではログ用にGrafana LokiやOpenSearchを使うよう勧めているので、Lokiの代替になる、ログを保存するといった選択肢は本文と矛盾します。

Q3（detail）正解 A（検証モデル A）
  設問の和訳：Prometheusの初期開発について何が言えますか。
  設問：What can be said about the early development of Prometheus?
  A. It was funded mostly by one company in its early development.
     初期開発の大部分は、ある1社によって資金面で支援された。
  B. It is now maintained only by its two original authors.
     現在は最初の2人の作者だけが保守している。
  C. It was first released as part of Grafana Loki.
     最初はGrafana Lokiの一部として公開された。
  D. It was sponsored by SoundCloud and later handed over to Grafana.
     SoundCloud の支援を受け、その後 Grafana に引き渡された。
  根拠：段落 10「The majority of its initial development was sponsored by SoundCloud.」
  解説：段落 10 に、初期開発の大部分は SoundCloud が支援したとあります。SoundCloud の支援は本文どおりですが、その後 Grafana に引き渡されたとは書かれていません。段落 11 には、今は多くの企業や個人が保守・拡張しているとあるので、最初の 2 人の作者だけが保守しているという選択肢も誤りです。Grafana Loki の一部として公開されたという記述もありません。

---- 本文の和訳 ----
### なぜプッシュではなくプルなのか?
(1) HTTP経由でのプルには、多くの利点があります。
(2) 必要に応じて、追加の監視インスタンスを起動できます。たとえば、変更を開発している間はノートPC上で起動できます。
(3) 対象がダウンしているかどうかを、より簡単かつ確実に判断できます。
(4) 対象に手動でアクセスし、Webブラウザでその健全性を確認できます。
(5) 全体として、プルはプッシュよりもわずかに優れていると私たちは考えていますが、監視システムを検討する際の重要な判断材料とみなすべきではありません。
(6) どうしてもプッシュしなければならない場合のために、Pushgatewayを提供しています。
### ログをPrometheusに取り込むにはどうすればよいですか?
(7) 端的に言うと、やめてください。代わりに Grafana Loki や OpenSearch のようなものを使ってください。
(8) 詳しく言うと、Prometheusはメトリクスを収集・処理するシステムであり、イベントログを記録するシステムではありません。Grafanaのブログ記事「Logs and Metrics and Graphs, Oh My!」では、ログとメトリクスの違いについて詳しく説明されています。
(9) アプリケーションログからPrometheusのメトリクスを抽出したい場合は、Grafana Lokiがまさにそのために設計されています。Lokiのメトリクスクエリのドキュメントを参照してください。
### Prometheusを作ったのは誰ですか?
(10) Prometheusは、Matt T. ProudとJulius Volzによって当初は個人的に始められました。初期開発の大部分はSoundCloudが支援しました。
(11) 現在は、幅広い企業や個人によって保守・拡張されています。

---- 用語集 ----
  - as needed（段落 2）：必要に応じて
  - reliably（段落 3）：確実に、信頼できる形で
  - is down（段落 3）：停止している、ダウンしている
  - inspect（段落 4）：調べる、確認する
  - Overall（段落 5）：全体として、総合的に見て
  - slightly（段落 5）：わずかに、少しだけ
  - a major point（段落 5）：重要な判断材料
  - collect（段落 8）：収集する
  - event logging system（段落 8）：イベントログを記録するシステム
  - extract（段落 9）：抽出する、取り出す
  - is designed for（段落 9）：〜のために作られている
  - The majority of（段落 10）：〜の大部分
  - sponsored（段落 10）：資金面で支援された
  - maintained（段落 11）：保守・維持管理される
  - a wide range of（段落 11）：幅広い〜


========== 問題 3582：I was told Prometheus “doesn't scale”.（Normal・211 語）==========

Q1（main_idea）正解 B（検証モデル B）
  設問の和訳：Prometheusは「doesn't scale」(スケールしない)という主張について、筆者は何と述べていますか。
  設問：What does the author say about the claim that Prometheus "doesn't scale"?
  A. It suggests that Prometheus cannot handle large workloads without extra tools.
     Prometheusは追加のツールがなければ大規模なワークロードを処理できないということを示している。
  B. It is mostly a sales message, because one Prometheus server can handle very large workloads.
     主に宣伝文句であり、1台のPrometheusサーバーでもかなり大規模なワークロードを処理できる。
  C. It was true for older versions, but recent releases have fixed the scaling issues.
     古いバージョンでは正しかったが、最近のリリースで拡張性の問題は解消された。
  D. It is accurate for most users, but only when Prometheus runs on a single machine.
     ほとんどのユーザーにとっては正確だが、Prometheusが1台のマシンで動く場合に限られる。
  根拠：段落 1「This is often more of a marketing claim than anything else.」
  解説：段落 1 は「doesn't scale」という主張を宣伝文句だと述べ、段落 2 で単一インスタンスでも数千万のアクティブな時系列を安定して扱えると説明しています。したがって、宣伝文句であり1台でも大規模に対応できるという内容が正解です。「追加ツールなしでは無理」「単一マシンの場合のみ正確」「古いバージョンでは正しかった」はいずれも本文に根拠がなく、むしろ主張を否定する本文と矛盾します。

Q2（detail）正解 D（検証モデル D）
  設問の和訳：本文によると、バージョン1.0.0に到達したリポジトリでは、破壊的変更はどのように示されますか。
  設問：According to the passage, how is a breaking change signaled in a repository that has reached version 1.0.0?
  A. The maintainers skip the 1.0.0 release for that repository.
     メンテナーがそのリポジトリの1.0.0リリースを飛ばす。
  B. A `[CHANGE]` note is added, but the major version number stays the same.
     リリースノートに `[CHANGE]` の印を付けるが、メジャーバージョンの番号は変えない。
  C. The repository is moved into an experimental component group.
     そのリポジトリが実験的コンポーネントのグループに移される。
  D. The version number of the major release goes up.
     メジャーリリースのバージョン番号が上がる。
  根拠：段落 5「Breaking changes are indicated by increments of the major version.」
  解説：段落 5 によると、1.0.0 に到達したリポジトリでは、破壊的変更はメジャーバージョンの増加で示されます。段落 6 の `[CHANGE]` はリリースノートで破壊的変更を指摘する印で、メジャーバージョンを上げないという意味ではありません。実験的コンポーネントへの移動や 1.0.0 の省略も本文にありません。

Q3（vocabulary）正解 D（検証モデル D）
  設問の和訳：段落 5 の「broadly」に最も近い意味はどれですか。
  設問：The word "broadly" in paragraph 5 is closest in meaning to ...
  A. rarely
  B. strictly
  C. officially
  D. roughly
  根拠：段落 5「All repositories in the Prometheus GitHub organization that have reached version 1.0.0 broadly follow semantic versioning.」
  解説：「broadly follow」は「おおむね従う」という意味で、「roughly」が最も近いです。「strictly」は逆の意味になります。後続の文で例外がありうると述べられていることも、完全ではなくおおむね従うという解釈を裏付けています。

---- 本文の和訳 ----
### Prometheusは「スケールしない」と言われました。
(1) これは多くの場合、何よりもまずマーケティング上の主張にすぎません。
(2) Prometheusの単一インスタンスは、Prometheusの長期ストレージソリューションを名乗る一部のシステムよりも高いパフォーマンスを発揮することがあります。数千万のアクティブな時系列があっても、Prometheusを安定して運用できます。
(3) それ以上が必要な場合には、いくつかの選択肢があります。Robust Perceptionブログの「Scaling and Federating Prometheus」は良い出発点であり、当サイトのインテグレーションのページに載っている長期ストレージシステムも同様です。
### Prometheusは何の言語で書かれていますか?
(4) Prometheusのコンポーネントの大半はGoで書かれています。Java、Python、Rubyで書かれているものもあります。
### Prometheusの機能、ストレージ形式、APIはどの程度安定していますか?
(5) バージョン1.0.0に到達した、PrometheusのGitHub organization内のすべてのリポジトリは、おおむねセマンティックバージョニングに従っています。破壊的変更は、メジャーバージョンの増加によって示されます。実験的コンポーネントには例外がありえますが、その場合はお知らせの中で明確にその旨が示されます。
(6) まだバージョン1.0.0に到達していないリポジトリでも、一般的にはかなり安定しています。私たちは、各リポジトリについて適切なリリースプロセスを整え、最終的に1.0.0をリリースすることを目指しています。いずれの場合でも、破壊的変更はリリースノート(`[CHANGE]` で示されます)で指摘されるか、まだ正式なリリースのないコンポーネントについては明確に周知されます。

---- 用語集 ----
  - marketing claim（段落 1）：マーケティング上の主張(宣伝文句)
  - performant（段落 2）：性能が高い、パフォーマンスに優れた
  - positioning themselves as（段落 2）：〜として自らを位置づける
  - reliably（段落 2）：安定して、確実に
  - active series（段落 2）：アクティブな時系列(現在データが書き込まれている時系列)
  - Federating（段落 3）：フェデレーションする(複数のサーバーの情報を階層的に集約する)
  - starting point（段落 3）：出発点、取りかかりとなるもの
  - broadly（段落 5）：おおむね、大まかに
  - semantic versioning（段落 5）：セマンティックバージョニング(意味に基づくバージョン番号の付け方)
  - Breaking changes（段落 5）：互換性を壊す変更、破壊的変更
  - increments（段落 5）：(数値の)増加、インクリメント
  - Exceptions（段落 5）：例外
  - experimental（段落 5）：実験的な
  - marked as（段落 5）：〜として印をつける、明記する
  - in general（段落 6）：一般的に、概して
  - aim for（段落 6）：〜を目指す
  - eventual（段落 6）：最終的な、いずれ訪れる
  - pointed out（段落 6）：指摘される、明示される


========== 問題 3594：What is Prometheus?（Normal・333 語）==========

Q1（main_idea）正解 C（検証モデル C）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. It compares Prometheus with other monitoring tools and recommends when each one should be chosen.
     Prometheus を他の監視ツールと比較し、それぞれをいつ選ぶべきかを勧めている。
  B. It explains why Prometheus joined the CNCF and how the project's governance works.
     Prometheus が CNCF に加わった理由と、プロジェクトのガバナンスの仕組みを説明している。
  C. It introduces Prometheus as a monitoring toolkit and explains its features and the metrics it handles.
     Prometheus を監視ツールキットとして紹介し、その機能と扱うメトリクスについて説明している。
  D. It lists the companies that adopted Prometheus and describes its user community.
     Prometheus を採用した企業を挙げ、そのユーザーコミュニティについて述べている。
  根拠：段落 1「Prometheus is an open-source systems monitoring and alerting toolkit originally built at SoundCloud.」
  解説：この文章は Prometheus が監視・アラートのツールキットであることを述べ、主な機能とメトリクスとは何かを説明しています。CNCF への参加は段落 1 で触れるだけで、ガバナンスの仕組みは説明していません。採用した企業の名前も挙げていません。他のツールとの比較やインストールの手順もありません。

Q2（detail）正解 C（検証モデル C）
  設問の和訳：機能一覧によると、Prometheus は通常どのように時系列データを収集しますか。
  設問：According to the feature list, how does Prometheus normally collect time series data?
  A. Applications send the data to a distributed storage cluster that every server node must share.
     アプリケーションが、すべてのサーバーノードが共有しなければならない分散ストレージクラスタにデータを送る。
  B. A service discovery tool writes the data to each single server node on a regular schedule.
     サービスディスカバリのツールが、定期的に各サーバーノードへデータを書き込む。
  C. The server retrieves the data itself over HTTP instead of waiting for it to be sent.
     サーバーが、データが送られてくるのを待たずに、HTTP 経由で自らデータを取得する。
  D. Every application pushes the data to a required gateway that sits between it and the server.
     すべてのアプリケーションが、自身とサーバーの間にある必須のゲートウェイにデータをプッシュする。
  根拠：段落 8「time series collection happens via a pull model over HTTP」
  解説：機能一覧では、時系列データの収集は HTTP 経由のプルモデルで行われるとされています。つまりサーバー側が取りに行く方式です。分散ストレージには依存しない(段落 7)ので、分散ストレージクラスタを共有するという選択肢は誤りです。プッシュは仲介ゲートウェイ経由で「サポートされる」だけで、必須ではありません(段落 9)。サービスディスカバリはターゲットを見つけるための仕組みで、データを書き込むものではありません。

Q3（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 3 の「elaborate」に最も近い意味はどれですか。
  設問：The word "elaborate" in paragraph 3 is closest in meaning to ...
  A. more detailed
  B. more official
  C. more visual
  D. more recent
  根拠：段落 3「For more elaborate overviews of Prometheus, see the resources linked from the media section.」
  解説：「more elaborate overviews」は、この文書の簡単な紹介よりも詳しい概要を指します。そのため「more detailed」が最も近い意味です。新しさ、公式性、視覚的であることは文脈から読み取れません。

Q4（purpose）正解 D（検証モデル D）
  設問の和訳：著者はなぜ段落 13 で遅い Web アプリケーションについて述べていますか。
  設問：Why does the author describe a slow web application in paragraph 13?
  A. To prove that adding more servers is always the best remedy for a slow application.
     サーバーを増やすことが、遅いアプリケーションに対して常に最善の解決策であると証明するため。
  B. To explain that Prometheus can only monitor web servers and not other kinds of systems.
     Prometheus が監視できるのは Web サーバーだけで、他の種類のシステムは監視できないと説明するため。
  C. To show that slow applications are usually caused by too many active database connections.
     遅いアプリケーションの原因は、たいていアクティブなデータベース接続が多すぎることだと示すため。
  D. To illustrate how a metric can help reveal why an application behaves in a certain way.
     メトリクスが、アプリケーションが特定の挙動をする理由を明らかにするのにどう役立つかを示すため。
  根拠：段落 13「If you have the request count metric, you can determine the cause and increase the number of servers to handle the load.」
  解説：著者は遅い Web アプリケーションの例を使って、リクエスト数のメトリクスがあれば原因を突き止めて対処できることを示し、メトリクスの役割を説明しています。サーバー増設は一例であり、「常に最善」とは述べていません。Prometheus が Web サーバーしか監視できないという記述はなく、データベース接続数は段落 12 で測定対象の例として挙げられているだけで、遅さの原因とは述べられていません。

---- 本文の和訳 ----
### Prometheus とは?
(1) Prometheus は、もともと SoundCloud で作られたオープンソースのシステム監視・アラートツールキットです。2012 年の開始以来、多くの企業や組織が Prometheus を採用しており、このプロジェクトには非常に活発な開発者・ユーザーコミュニティがあります。現在は独立したオープンソースプロジェクトであり、特定の企業から独立して保守されています。この点を強調し、プロジェクトのガバナンス構造を明確にするため、Prometheus は 2016 年に Kubernetes に次ぐ 2 番目のホスト対象プロジェクトとして Cloud Native Computing Foundation に加わりました。
(2) Prometheus はメトリクスを時系列データとして収集・保存します。つまり、メトリクス情報は記録された時点のタイムスタンプとともに保存され、ラベルと呼ばれる任意のキーと値のペアも付けられます。
(3) Prometheus のより詳しい概要については、メディアセクションからリンクされているリソースを参照してください。
### 機能
(4) Prometheus の主な機能は次のとおりです。
(5) メトリクス名とキー/値のペアで識別される時系列データを持つ、多次元データモデル
(6) この多次元性を活用できる柔軟なクエリ言語 PromQL
(7) 分散ストレージに依存しない。単一のサーバーノードが自律的に動作する
(8) 時系列データの収集は、HTTP 経由のプルモデルで行われる
(9) 仲介ゲートウェイを介した時系列データのプッシュもサポートされている
(10) ターゲットは、サービスディスカバリまたは静的な設定によって検出される
(11) グラフ化とダッシュボード化に対応した複数のモード
### メトリクスとは?
(12) 専門用語を使わずに言えば、メトリクスとは数値による測定値のことです。時系列という用語は、時間の経過に伴う変化の記録を指します。何を測定したいかはアプリケーションごとに異なります。Web サーバーならリクエスト時間、データベースならアクティブな接続数やアクティブなクエリ数などが考えられます。
(13) メトリクスは、アプリケーションがなぜ特定の動き方をしているのかを理解するうえで重要な役割を果たします。たとえば、Web アプリケーションを運用していて、動作が遅いことに気づいたとします。アプリケーションで何が起きているのかを知るには、何らかの情報が必要です。たとえば、リクエスト数が多いときにアプリケーションが遅くなることがあります。リクエスト数のメトリクスがあれば、原因を特定し、サーバーの数を増やして負荷に対処できます。

---- 用語集 ----
  - inception（段落 1）：始まり、開始
  - adopted（段落 1）：採用した、導入した
  - standalone（段落 1）：独立した、単独で成り立つ
  - emphasize（段落 1）：強調する
  - governance（段落 1）：ガバナンス、運営・統治の仕組み
  - alongside（段落 2）：〜と一緒に、〜と並んで
  - elaborate（段落 3）：詳細な、手の込んだ
  - leverage（段落 6）：〜を有効に活用する
  - reliance（段落 7）：依存
  - autonomous（段落 7）：自律した、他に頼らず単独で動ける
  - intermediary（段落 9）：仲介の、中継役の
  - layperson（段落 12）：専門家ではない人、素人
  - refers to（段落 12）：〜を指す
  - differs from（段落 12）：〜と異なる
  - determine（段落 13）：特定する、突き止める


========== 問題 3622：Counter vs. gauge, summary vs. histogram（Normal・219 語）==========

Q1（detail）正解 C（検証モデル C）
  設問の和訳：段落 2 によると、カウンターとゲージのどちらを使うかはどのように決められますか。
  設問：According to paragraph 2, how can you decide between a counter and a gauge?
  A. If the value is reset at restart, it should be a gauge.
     値が再起動時にリセットされるなら、ゲージにすべきである。
  B. If the value is an average, it should be a histogram.
     値が平均値なら、ヒストグラムにすべきである。
  C. If the value can decrease, it should be a gauge.
     値が減る可能性があるなら、ゲージにすべきである。
  D. If the value is measured in seconds, it should be a counter.
     値が秒単位で測定されるなら、カウンターにすべきである。
  根拠：段落 2「if the value can go down, it is a gauge.」
  解説：段落 2 に、値が下がり得るならゲージという経験則が書かれています。再起動時のリセットはカウンターでも起こるため、リセットされるからゲージとは言えません。秒単位やヒストグラムの基準は本文にありません。

Q2（inference）正解 D（検証モデル D）
  設問の和訳：段落 3 からカウンターについて何が推測できますか。
  設問：What can be inferred about counters from paragraph 3?
  A. Counters should never be used in production monitoring.
     カウンターは本番環境の監視では決して使うべきではない。
  B. Counters are best for values such as temperature or memory.
     カウンターは温度やメモリのような値に最も適している。
  C. Counters should be reset regularly to stay accurate.
     カウンターは正確さを保つために定期的にリセットすべきである。
  D. Counters are mostly useful after applying `rate()` to them.
     カウンターは主に `rate()` を適用した後で役に立つ。
  根拠：段落 3「Raw counters are rarely useful. Use the `rate()` function to get the per-second rate at which they are increasing.」
  解説：段落 3 では、生のカウンターはめったに役に立たず、`rate()` で毎秒の増加率を得るよう述べています。つまり `rate()` を適用して初めて有用になります。温度やメモリはゲージの例です。カウンターを決して使うなとも、定期的にリセットせよとも書かれていません。

Q3（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 4 の「in-progress」に最も近い意味はどれですか。
  設問：The word "in-progress" in paragraph 4 is closest in meaning to ...
  A. already finished
  B. waiting to start
  C. still being handled
  D. stored in memory
  根拠：段落 4「They are useful for snapshots of state, such as in-progress requests, free/total memory, or temperature.」
  解説：「in-progress requests」は、まだ処理が終わっていない、処理中のリクエストを指すので、「still being handled」が最も近いです。「already finished」(もう終わった)と「waiting to start」(始まるのを待っている)は処理中でないリクエストを表し、「stored in memory」(メモリにある)は進み具合ではなく置き場所の話で、どれも文脈に合いません。

---- 本文の和訳 ----
### カウンターとゲージ、サマリーとヒストグラム
(1) 4つの主要なメトリクス型のうち、あるメトリクスにどれを使うべきかを知っておくことは重要です。
(2) カウンターとゲージのどちらかを選ぶには、簡単な経験則があります。値が下がり得るなら、それはゲージです。
(3) カウンターは増えることしかできません(プロセスの再起動時などにはリセットされます)。イベントの数や、各イベントごとの何らかの量を累積するのに便利です。たとえば、HTTPリクエストの総数や、HTTPリクエストで送信された総バイト数などです。生のカウンターが役に立つことはめったにありません。`rate()` 関数を使って、増加している毎秒あたりの割合を取得してください。
(4) ゲージは値を設定でき、増えたり減ったりします。処理中のリクエスト、空き/合計メモリ、温度など、状態のスナップショットに便利です。ゲージに対して `rate()` を使ってはいけません。
(5) サマリーとヒストグラムはより複雑なメトリクス型で、それぞれ専用のセクションで説明されています。
### 経過時間ではなくタイムスタンプを使う
(6) 何かが起きてからの経過時間を追跡したい場合は、経過時間ではなく、それが起きた時点のUnixタイムスタンプをエクスポートしてください。
(7) タイムスタンプをエクスポートしておけば、式 `time() - my_timestamp_metric` を使ってイベントからの経過時間を計算できます。これにより、更新ロジックが不要になり、更新ロジックが止まってしまう問題からも守られます。

---- 用語集 ----
  - pick between（段落 2）：~のどちらかを選ぶ
  - gauge（段落 2）：ゲージ(増減する値を表すメトリクス型)
  - rule of thumb（段落 2）：経験則、大まかな目安
  - go down（段落 2）：下がる、減る
  - go up（段落 3）：上がる、増える
  - reset（段落 3）：ゼロに戻る、リセットされる
  - accumulating（段落 3）：積み上げる、累積する
  - Raw（段落 3）：加工されていない、生の
  - counters（段落 3）：カウンター(増加のみするメトリクス型)
  - rarely（段落 3）：めったに~ない
  - snapshots（段落 4）：ある時点の状態を切り取ったもの
  - in-progress（段落 4）：処理中の、進行中の
  - complex（段落 5）：複雑な
  - track（段落 6）：追跡する、記録して把握する
  - export（段落 6）：(メトリクスとして)公開する、出力する
  - protecting you against（段落 7）：~から守る、~を防ぐ
  - getting stuck（段落 7）：止まってしまう、動かなくなる


========== 問題 3626：Should I be using the Pushgateway?（Normal・331 語）==========

Q1（main_idea）正解 C（検証モデル C）
  設問の和訳：この文章の主旨は何ですか。
  設問：What is the main point of this passage?
  A. The Pushgateway should replace pull-based collection because it avoids the cost of instance health monitoring.
     Pushgateway はインスタンスのヘルス監視のコストを避けられるので、プル型の収集に置き換えるべきである。
  B. The Pushgateway is mainly useful for long-running services that are scraped every few seconds.
     Pushgateway が主に役立つのは、数秒ごとにスクレイプされる、長く動き続けるサービスである。
  C. The Pushgateway fits only a few cases, and using it by default creates operational problems.
     Pushgateway が適しているのはごく限られたケースだけであり、デフォルトで使うと運用上の問題が生じる。
  D. The Pushgateway deletes stale metrics on its own, so it is safest for per-instance monitoring.
     Pushgateway は古いメトリクスを自動で削除するので、インスタンス単位の監視に最も安全である。
  根拠：段落 2「We only recommend using the Pushgateway in certain limited cases.」
  解説：段落 2 で、Pushgateway は限られたケースでのみ推奨され、通常のプルモデルの代わりに無造作に使うと落とし穴があると述べられ、その後その問題点が列挙されています。プル型を置き換えるべきだという選択肢は逆です。数秒ごとにスクレイプされるサービスに役立つという選択肢は、段落 1 の「スクレイプできないジョブ」のための中継サービスという説明と合いません。古いメトリクスを自動で削除するという選択肢も、段落 5 と段落 6 に反します(手動で削除する必要がある)。

Q2（detail）正解 A（検証モデル A）
  設問の和訳：本文によると、Pushgateway にプッシュされた系列はどうなりますか。
  設問：According to the passage, what happens to series that have been pushed to the Pushgateway?
  A. Pushed series remain visible to Prometheus until someone removes them through the API by hand.
     プッシュされた系列は、誰かが API を通じて手動で削除するまで Prometheus から見え続ける。
  B. Pushed series are deleted whenever an instance label is renamed or the sending process is removed.
     プッシュされた系列は、インスタンスラベルが変更されたり送信元のプロセスが削除されたりするたびに削除される。
  C. Pushed series expire automatically once the job that sent them has stopped running for a while.
     プッシュされた系列は、送信したジョブがしばらく停止すると自動的に期限切れになる。
  D. Pushed series are removed when Prometheus scrapes them and generates the `up` metric for them.
     プッシュされた系列は、Prometheus がそれをスクレイプして `up` メトリクスを生成すると削除される。
  根拠：段落 5「The Pushgateway never forgets series pushed to it and will expose them to Prometheus forever unless those series are manually deleted via the Pushgateway's API.」
  解説：段落 5 によると、Pushgateway は送られた系列を忘れず、API で手動削除しない限り永遠に Prometheus に公開し続けます。自動的に期限切れになるという内容や、送信元の削除・名前変更で消えるという内容は、段落 6 の「インスタンスが名前変更・削除されてもメトリクスは残る」に反します。`up` メトリクスはスクレイプ時に生成されるもので、プッシュされた系列を削除するものではありません。

Q3（vocabulary）正解 D（検証モデル D）
  設問の和訳：段落 6 の「stale」に最も近い意味はどれですか。
  設問：The word "stale" in paragraph 6 is closest in meaning to ...
  A. duplicated across several different instance labels
  B. incorrectly formatted and rejected by Prometheus
  C. temporarily unavailable because of a network failure
  D. outdated and no longer matching any running instance
  根拠：段落 6「When using the Pushgateway, this is not the case, and you would now have to delete any stale metrics manually or automate this lifecycle synchronization yourself.」
  解説：段落 6 では、インスタンスがなくなってもそのメトリクスが Pushgateway に残り続ける問題が説明されています。この文脈の「stale」は、もう存在しないインスタンスのものなど、古くなって実態と合わないメトリクスを指します。ネットワーク障害、重複、形式の誤りについては述べられていません。

Q4（purpose）正解 A（検証モデル A）
  設問の和訳：著者はなぜ、サービス全体の多数のユーザーを削除するバッチジョブに言及していますか。
  設問：Why does the author mention a batch job that deletes a number of users for an entire service?
  A. To show a job whose results concern a whole service rather than a single machine
     結果が単一のマシンではなくサービス全体に関わるジョブの例を示すため。
  B. To show a job that must run on every machine and report a separate instance label
     すべてのマシンで実行され、それぞれ別のインスタンスラベルで報告しなければならないジョブの例を示すため。
  C. To show a batch job whose metrics should be scraped directly by Prometheus every minute
     メトリクスを Prometheus が毎分直接スクレイプすべきバッチジョブの例を示すため。
  D. To show a job that is risky because it deletes data stored inside the Pushgateway
     Pushgateway 内に保存されたデータを削除するため危険なジョブの例を示すため。
  根拠：段落 7「for example, a batch job that deletes a number of users for an entire service」
  解説：段落 7 では、サービスレベルのバッチジョブを「特定のマシンやジョブインスタンスに意味的に関連しないもの」と定義し、その例としてサービス全体のユーザーを削除するバッチジョブを挙げています。したがって、サービス全体に関わるジョブの例として挙げられています。インスタンスラベルを付けて報告するジョブというのは、むしろ本文が避けるよう述べている点です。また、直接スクレイプする対象ではなく、Pushgateway 内のデータを削除するジョブでもありません。

---- 本文の和訳 ----
(1) Pushgateway は、スクレイプできないジョブからメトリクスをプッシュできるようにする中継サービスです。詳細は「Pushing metrics」を参照してください。
### Pushgateway を使うべきか?
(2) Pushgateway の使用は、限られた特定のケースでのみ推奨します。一般的なメトリクス収集で、Prometheus 通常のプルモデルの代わりによく考えずに Pushgateway を使うと、いくつかの落とし穴があります。
(3) 1 つの Pushgateway を通して複数のインスタンスを監視すると、その Pushgateway が単一障害点になると同時に、ボトルネックになる可能性もあります。
(4) (スクレイプのたびに生成される)`up` メトリクスによる、Prometheus の自動的なインスタンスヘルス監視が使えなくなります。
(5) Pushgateway はプッシュされた系列を忘れることがなく、Pushgateway の API で手動削除しない限り、それらを永遠に Prometheus に公開し続けます。
(6) この最後の点は、ジョブの複数のインスタンスが `instance` ラベルなどで Pushgateway 上のメトリクスを区別している場合に、特に重要です。その場合、送信元のインスタンスが名前変更または削除されても、そのインスタンスのメトリクスは Pushgateway に残り続けます。これは、メトリクスのキャッシュとしての Pushgateway のライフサイクルが、そこへメトリクスをプッシュするプロセスのライフサイクルとは根本的に別のものだからです。これを Prometheus の通常のプル型監視と比べてみてください。プル型では、インスタンスが(意図的かどうかにかかわらず)消えると、そのメトリクスも自動的に一緒に消えます。Pushgateway を使う場合はそうならないため、古くなったメトリクスを手動で削除するか、このライフサイクルの同期を自分で自動化しなければなりません。
(7) 通常、Pushgateway の唯一の妥当なユースケースは、サービスレベルのバッチジョブの結果を取得することです。「サービスレベル」のバッチジョブとは、特定のマシンやジョブインスタンスと意味的に関連しないジョブのことです(例:サービス全体で多数のユーザーを削除するバッチジョブ)。このようなジョブのメトリクスには、特定のマシンやインスタンスのライフサイクルとプッシュされたメトリクスを切り離すため、マシンやインスタンスのラベルを含めるべきではありません。これにより、Pushgateway 上の古いメトリクスを管理する負担が減ります。バッチジョブの監視に関するベストプラクティスも参照してください。

---- 用語集 ----
  - intermediary（段落 1）：仲介役の、中間に立つもの
  - scraped（段落 1）：(Prometheus によって)メトリクスを収集される
  - pitfalls（段落 2）：落とし穴、思わぬ問題点
  - blindly（段落 2）：よく考えずに、無条件に
  - single point of failure（段落 3）：単一障害点(そこが壊れると全体が止まる箇所)
  - bottleneck（段落 3）：ボトルネック、処理全体の速度を制限する部分
  - differentiate（段落 6）：区別する、見分けがつくようにする
  - originating（段落 6）：(メトリクスの)送信元となる
  - lifecycle（段落 6）：ライフサイクル、生成から消滅までの期間
  - along with（段落 6）：〜と一緒に、〜とともに
  - stale（段落 6）：古くなった、もう実態と合っていない
  - semantically（段落 7）：意味のうえで、意味的に
  - decouple（段落 7）：切り離す、依存関係をなくす
  - burden（段落 7）：負担


========== 問題 3623：Inner loops（Normal・221 語）==========

Q1（main_idea）正解 B（検証モデル B）
  設問の和訳：この文章は、非常に頻繁に実行される内側のループのコードについて何を推奨していますか。
  設問：What does the passage recommend for code that runs in a very hot inner loop?
  A. Disable all metrics in performance-critical code and rely on logs to monitor it instead.
     性能が重要なコードではすべてのメトリクスを無効にし、代わりにログで監視する。
  B. Reduce the number of metrics updated in very hot code, and avoid labels or cache label lookups.
     非常に頻繁に実行されるコードでは更新するメトリクスの数を減らし、ラベルを避けるかラベル検索の結果をキャッシュする。
  C. Increment metrics only once per second in the inner loop by using a background timer thread.
     バックグラウンドのタイマースレッドを使って、内側のループでは1秒に1回だけメトリクスを増やす。
  D. Replace counters with duration metrics because getting the time is cheaper than incrementing.
     時間の取得はインクリメントより軽いため、カウンターを継続時間メトリクスに置き換える。
  根拠：段落 3「limit the number of metrics you increment in the inner loop and avoid labels (or cache the result of the label lookup, for example, the return value of `With()` in Go or `labels()` in Java) where possible.」
  解説：段落 3 では、内側のループで増やすメトリクスの数を制限し、ラベルを避ける(またはラベル検索の結果をキャッシュする)よう勧めています。メトリクスをすべて無効にするとは述べられていません。タイマースレッドで1秒に1回だけ更新するという方法も出てきません。また、段落 4 では時間の取得はシステムコールを伴う可能性があるため注意すべきとしており、時間のほうが安いという主張は本文と逆です。

Q2（detail）正解 C（検証モデル C）
  設問の和訳：段落 4 によると、継続時間に関わるメトリクスの更新に注意すべきなのはなぜですか。
  設問：According to paragraph 4, why should developers be careful with metric updates involving durations?
  A. The metric may require more labels than the counter.
     メトリクスがカウンターよりも多くのラベルを必要とすることがあるから。
  B. The metric may be exported with a default value of `0`.
     メトリクスがデフォルト値 `0` でエクスポートされることがあるから。
  C. The metric may need a syscall to read the current time.
     メトリクスが現在時刻を読み取るためにシステムコールを必要とすることがあるから。
  D. The metric may be updated only by a single thread.
     メトリクスが単一のスレッドからしか更新できないことがあるから。
  根拠：段落 4「Beware also of metric updates involving time or durations, as getting the time may involve a syscall.」
  解説：段落 4 によると、時間や継続時間に関わるメトリクス更新に注意すべき理由は、時刻の取得にシステムコールが必要になる場合があるからです。デフォルト値 `0` のエクスポートは段落 5・6 の「存在しないメトリクス」への対処の話で、性能上の注意とは無関係です。ラベルの数やスレッドの制約は、その理由として述べられていません。

Q3（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 4 の「Beware」に最も近い意味はどれですか。
  設問：The word "Beware" in paragraph 4 is closest in meaning to ...
  A. be careful about
  B. get rid of
  C. make use of
  D. ask about
  根拠：段落 4「Beware also of metric updates involving time or durations, as getting the time may involve a syscall.」
  解説：「Beware of 〜」は「〜に用心する、気をつける」という意味で、「be careful about」が最も近いです。段落 4 では、時刻の取得に性能上のコストがあり得るため、時間や所要時間を扱うメトリクスの更新に気をつけるよう促しています。「get rid of」(取り除く)・「make use of」(利用する)・「ask about」(尋ねる)は、注意を促す文脈に合いません。

---- 本文の和訳 ----
### インナーループ
(1) 一般に、計装による追加のリソースコストは、運用や開発にもたらされる利点によって十分に上回られます。
(2) 性能が重要なコード、または1つのプロセス内で1秒間に10万回以上呼び出されるコードでは、更新するメトリクスの数に多少注意を払うとよいでしょう。
(3) Java のカウンターは、競合の度合いにもよりますが、インクリメントに12〜17ナノ秒かかります。他の言語でも同程度の性能になるでしょう。その時間が内側のループにとって無視できないものであれば、内側のループでインクリメントするメトリクスの数を制限し、可能な限りラベルを避けてください(または、ラベル検索の結果、たとえば Go の `With()` や Java の `labels()` の戻り値をキャッシュしてください)。
(4) 時間や継続時間を伴うメトリクスの更新にも注意してください。時刻の取得にはシステムコールが必要になる場合があるためです。性能が重要なコードに関するあらゆる事柄と同様に、特定の変更による影響を判断する最良の方法はベンチマークです。
### メトリクスの欠落を避ける
(5) 何かが起きるまで存在しない時系列は扱いにくいものです。通常の単純な操作では、それらを正しく処理するのに不十分になるからです。これを避けるには、存在する可能性があると事前にわかっている時系列には、`0` のようなデフォルト値をエクスポートしてください。
(6) ほとんどの Prometheus クライアントライブラリ(Go、Java、Python を含む)は、ラベルのないメトリクスに対して自動的に `0` をエクスポートしてくれます。

---- 用語集 ----
  - instrumentation（段落 1）：計装(コードにメトリクスや計測用の処理を組み込むこと)
  - outweighed（段落 1）：〜を上回る、〜より重要である
  - performance-critical（段落 2）：性能が極めて重要な
  - take some care（段落 2）：注意を払う、気を付ける
  - contention（段落 3）：競合(複数のスレッドが同じリソースを奪い合うこと)
  - inner loop（段落 3）：内側のループ、最も頻繁に実行されるループ
  - limit（段落 3）：〜を制限する、抑える
  - cache（段落 3）：〜をキャッシュする、再利用のために保存しておく
  - lookup（段落 3）：検索、参照
  - Beware（段落 4）：用心する、注意する
  - syscall（段落 4）：システムコール
  - benchmarks（段落 4）：ベンチマーク(性能測定)
  - deal with（段落 5）：〜を扱う、〜に対処する
  - sufficient（段落 5）：十分な
  - in advance（段落 5）：あらかじめ、事前に


========== 問題 3625：Why include unit and type suffixes in metric names?（Hard・222 語）==========

Q1（main_idea）正解 C（検証モデル C）
  設問の和訳：このセクションの要点は何ですか。
  設問：What is the main point of this section?
  A. Prometheus allows unit and type in metric names but considers OpenTelemetry's approach to be more reliable.
     Prometheusは単位と型をメトリクス名に含めることを認めているが、OpenTelemetryの方法のほうが信頼できると考えている。
  B. Prometheus requires unit and type in metric names so that they can be removed from labels and metadata.
     Prometheusは、単位と型をラベルやメタデータから取り除けるように、メトリクス名に含めることを必須としている。
  C. Prometheus recommends putting unit and type in metric names even when they are stored in other places.
     Prometheusは、単位と型が他の場所に保存されていても、メトリクス名に含めることを推奨している。
  D. Prometheus recommends putting unit and type in metric names only when no schema or metadata exists.
     Prometheusは、スキーマやメタデータが存在しない場合にのみ、単位と型をメトリクス名に含めることを推奨している。
  根拠：段落 2「Prometheus strongly recommends including unit and type in a metric name, even if you store that information elsewhere」
  解説：段落 2 によると、Prometheusは情報を別の場所に保存していても、単位と型をメトリクス名に含めることを強く推奨しています。「スキーマやメタデータがない場合のみ」という限定は本文にありません。OpenTelemetryの方法のほうが信頼できるという記述もなく、必須とされているわけでもありません。

Q2（detail）正解 C（検証モデル C）
  設問の和訳：段落 3 によると、メトリクスは一般的にどのように利用されていますか。
  設問：According to paragraph 3, how are metrics commonly consumed?
  A. A metric is mainly used by developers who run ad hoc queries with autocompletion and pop-ups.
     メトリクスは主に、オートコンプリートやポップアップを使ってアドホックなクエリを実行する開発者に使われる。
  B. A metric is usually queried in a modern UI, which always shows rich type and unit information.
     メトリクスは通常モダンなUIでクエリされ、そのUIは常に型と単位の豊富な情報を表示する。
  C. A metric is often read as plain YAML configuration, where its type and unit are not visible.
     メトリクスはプレーンなYAML設定として読まれることが多く、その場合は型と単位が見えない。
  D. A metric is normally stored with a schema, so engineers can find its unit by checking the YAML.
     メトリクスは通常スキーマとともに保存されるため、エンジニアはYAMLを確認すれば単位を見つけられる。
  根拠：段落 3「Majority of the consumption comes in a form of the plain YAML configuration for variety of observability tools like alerting, recording, autoscaling, dashboards, analysis, processing, etc.」
  解説：段落 3 では、メトリクスの利用の大半はアラートやダッシュボードなどのツール向けのプレーンなYAML設定の形で行われると述べています。そこではUIのような豊富な情報が表示されないため、名前に単位と型が必要になります。UIでのアドホックなクエリは「唯一の方法ではない」とされており、主な利用方法ではありません。

Q3（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 4 の「collide」に最も近い意味はどれですか。
  設問：The word "collide" in paragraph 4 is closest in meaning to ...
  A. to come together in a way that causes conflict
  B. to be deleted automatically by the system
  C. to grow more slowly than other series
  D. to be renamed by a monitoring tool
  根拠：段落 4「there are cases where lack of unit and type information in the metric name will cause certain series to collide (e.g. `process_cpu` for seconds and milliseconds).」
  解説：「collide」は、ここでは同じ名前のメトリクスが秒とミリ秒のように異なる意味を持ちながら衝突し、混ざってしまうことを表します。自動削除、改名、成長速度の低下は本文に書かれていません。

---- 本文の和訳 ----
### なぜメトリクス名に単位と型のサフィックスを含めるのか?
(1) 一部のメトリクス命名規則(例: OpenTelemetry)では、メトリクスの単位や型に関する情報をメトリクス名に含めることを推奨していない、あるいは許可すらしていません。よくある主張は、それらの情報はすでに他の場所(例: スキーマ、メタデータ、他のラベルなど)で定義されている、というものです。
(2) Prometheusは、その情報を別の場所に保存している場合でも、メトリクス名に単位と型を含めることを強く推奨しています。これには次のような現実的な理由があります。
(3) メトリクス利用の信頼性とUX: PromQLでメトリクスを使うためにモダンなUIを操作するときは、メトリクスの型や単位に関する豊富な情報(オートコンプリート、オーバーレイ、ポップアップ)を表示できます。しかし残念ながら、強力なUIでの対話的でアドホックなクエリは、ユーザーがメトリクスを扱う唯一の方法ではありません。メトリクスの利用エコシステムは広大です。利用の大半は、アラート、レコーディング、オートスケーリング、ダッシュボード、分析、処理など、さまざまなオブザーバビリティツール向けのプレーンなYAML設定の形で行われます。特に監視やSREのインシデント対応では、プレーンなYAML上のPromQL式を見て、扱っているメトリクスの型と単位を把握できることが重要です。
(4) メトリクスの衝突: 採用の拡大や時間の経過によるメトリクスの変更に伴い、メトリクス名に単位と型の情報がないために、特定の系列が衝突してしまうケースがあります(例: 秒とミリ秒の両方に使われる `process_cpu`)。

---- 用語集 ----
  - conventions（段落 1）：慣例、規約
  - argument（段落 1）：主張、論拠
  - metadata（段落 1）：メタデータ(データを説明する付随情報)
  - strongly recommends（段落 2）：強く推奨する
  - elsewhere（段落 2）：他の場所で
  - practical（段落 2）：実用的な、現実的な
  - consumption（段落 3）：(メトリクスの)利用、消費
  - interacting with（段落 3）：〜を操作する、〜とやり取りする
  - adhoc（段落 3）：その場限りの、臨時の
  - ecosystem（段落 3）：エコシステム(関連するツールや利用者の集まり)
  - vast（段落 3）：広大な、非常に大きい
  - comes in（段落 3）：〜の形で存在する、現れる
  - look on（段落 3）：〜を見る
  - underlying（段落 3）：根底にある、基となる
  - adoption（段落 4）：採用、導入の広がり
  - lack of（段落 4）：〜の欠如、不足
  - collide（段落 4）：衝突する、名前が重複して混ざる


========== 問題 3564：Maintainability and purity（Hard・258 語）==========

Q1（main_idea）正解 A（検証モデル A）
  設問の和訳：この節の主なテーマは何ですか。
  設問：What is the main topic of this section?
  A. How much effort to spend on making the exported metrics ideal
     エクスポートするメトリクスを理想的なものにするために、どれだけ労力をかけるか
  B. Whether to write an exporter or rely on direct instrumentation instead
     エクスポーターを書くか、代わりに直接の計装に頼るか
  C. How many metrics an exporter can expose without slowing the target system
     対象システムを遅くせずに、エクスポーターがいくつのメトリクスを公開できるか
  D. Which monitoring system should be chosen as the source of metrics
     メトリクスの取得元としてどの監視システムを選ぶべきか
  根拠：段落 4「The main decision you need to make when writing an exporter is how much work you’re willing to put in to get perfect metrics out of it.」
  解説：段落 4 に、エクスポーターを書く際の主な判断は、完璧なメトリクスを得るためにどれだけ労力をかけるつもりかだと書かれています。取得元の監視システムの選択、直接の計装との選択、性能への影響については、この節では述べられていません。

Q2（detail）正解 C（検証モデル C）
  設問の和訳：本文によると、`meminfo` コレクターが少量の変換しか行わないのはなぜですか。
  設問：According to the passage, why does the `meminfo` collector do only a small amount of transformation?
  A. The file it reads is parsed by hand and built specifically for that one collector.
     読み取るファイルは手作業で解析され、そのコレクター専用に作られている。
  B. Its raw results are already valid metrics, so no transformation is needed at all.
     生の結果がすでに有効なメトリクスであるため、変換はまったく必要ない。
  C. The values it reads differ between kernel releases, so it applies only a minimal conversion.
     読み取る値がカーネルのリリースごとに異なるため、最小限の変換しか行わない。
  D. It exposes only a handful of metrics that rarely change, so perfection is easy.
     公開するメトリクスがごくわずかで、めったに変わらないため、完璧にするのは簡単である。
  根拠：段落 7「For the `meminfo` collector the results vary across kernel versions so we end up doing just enough of a transform to create valid metrics.」
  解説：段落 7 によると、`meminfo` コレクターは結果がカーネルのバージョンごとに異なるため、有効なメトリクスを作るのに足りる程度の変換だけを行います。ファイルを手作業で解析して専用のメトリクスを作るのは `mdadm` コレクターの説明で、メトリクスが少なく変化も少ないのは HAProxy エクスポーターの例です。また、変換が不要とは書かれておらず、最低限の変換は行っています。

Q3（vocabulary）正解 D（検証モデル D）
  設問の和訳：段落 1 の「black and white」に最も近い意味はどれですか。
  設問：The phrase "black and white" in paragraph 1 is closest in meaning to ...
  A. limited to two options
  B. fully documented
  C. easy to measure
  D. simple and clear-cut
  根拠：段落 1「When taking metrics from another monitoring or instrumentation system, things tend not to be so black and white.」
  解説：「not so black and white」は「それほど白黒はっきりしていない、単純ではない」という意味で、「simple and clear-cut」が最も近いです。他の監視システムからメトリクスを取る場合は、自分のコードを計装する場合のように明確な規則だけでは済まない、と述べています。「limited to two options」(選択肢が 2 つしかない)は白と黒という字面に引きずられた読みで、「fully documented」(すべて文書化された)・「easy to measure」(測りやすい)は、規則が明確かどうかという文脈に合いません。

---- 本文の和訳 ----
(1) 自分のコードを計装する場合は、Prometheus クライアントライブラリでコードを計装する際の一般的なルールに従うべきです。一方、別の監視システムや計装システムからメトリクスを取得する場合は、物事はそれほど単純ではない傾向があります。
(2) このドキュメントでは、エクスポーターやカスタムコレクターを書く際に考慮すべき事項を説明します。ここで扱う理論は、直接計装を行う人にとっても参考になるでしょう。
(3) エクスポーターを書いていて、ここに書かれている内容で不明な点がある場合は、IRC(libera の #prometheus)またはメーリングリストでご連絡ください。
### 保守性と純粋さ
(4) エクスポーターを書く際に下すべき主な判断は、完璧なメトリクスを得るためにどれだけの労力をかけるつもりがあるか、ということです。
(5) 対象のシステムにメトリクスがほんの少ししかなく、めったに変わらないのであれば、すべてを完璧にするのは簡単な選択です。良い例が HAProxy エクスポーターです。
(6) 一方、システムに数百ものメトリクスがあり、新しいバージョンで頻繁に変わる場合に完璧を目指すと、継続的に多くの作業を抱え込むことになります。MySQL エクスポーターはこちら側に位置します。
(7) node exporter は両方の性質が混ざっており、複雑さはモジュールごとに異なります。たとえば `mdadm` コレクターは、ファイルを手作業でパースし、そのコレクター専用に作られたメトリクスを公開しているので、どうせならメトリクスを正しく作ったほうがよいのです。`meminfo` コレクターの場合は、結果がカーネルのバージョンによって異なるため、有効なメトリクスを作るのに足りる程度の変換だけを行うことになります。

---- 用語集 ----
  - instrumenting（段落 1）：(コードに)計測用の仕組みを組み込む
  - black and white（段落 1）：白黒はっきりしている、単純明快な
  - put in（段落 4）：(時間や労力を)注ぎ込む
  - handful（段落 5）：少数、わずかな数
  - On the other hand（段落 6）：一方で、他方では
  - ongoing（段落 6）：継続的な、進行中の
  - spectrum（段落 6）：(両極の間に広がる)範囲、幅
  - hand-parses（段落 7）：(既存のパーサーを使わず)手作業で書いたコードで解析する
  - exposes（段落 7）：(メトリクスなどを外部から取得できるように)公開する
  - may as well（段落 7）：~したほうがよい、~しても同じことだ
  - vary（段落 7）：異なる、ばらつく
  - end up（段落 7）：結局~することになる
  - transform（段落 7）：変換(処理)


========== 問題 3703：Event-Driven Architecture（Normal・243 語）==========

Q1（detail）正解 C（検証モデル C）
  設問の和訳：本文によると、ストリームはどのようにして応答時間を改善しますか。
  設問：According to the passage, how do streams improve response time?
  A. They guarantee that every dataset is stored on disk before the application starts reading any of it.
     アプリケーションが読み込みを始める前に、すべてのデータセットがディスクに保存されることを保証する。
  B. They replace the event-driven model of Node.js with a polling loop that checks for new data periodically.
     Node.js のイベント駆動モデルを、新しいデータを定期的に確認するポーリングループに置き換える。
  C. They let an application begin working on each piece of data as it arrives, without waiting for all of it.
     データが届いた時点でその一部ずつの処理を開始でき、全体を待つ必要がない。
  D. They require the whole payload to be received first so that the output can be generated in a single step.
     出力を一度に生成できるよう、ペイロード全体を先に受信することを必要とする。
  根拠：段落 5「When a chunk of data arrives, it can be processed without waiting for the entire payload or dataset to be received.」
  解説：段落 5 では、データのチャンクが届いた時点で、ペイロードやデータセット全体の受信を待たずに処理できると述べられています。ディスクへの事前保存やペイロード全体の先行受信は本文と逆の内容です。また、ストリームはイベント駆動を置き換えるのではなく、それと統合されるものなので、ポーリングに置き換えるという選択肢も誤りです。

Q2（main_idea）正解 A（検証モデル A）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. It explains how streams rely on Node.js's event-driven design and why this makes them valuable for handling data.
     ストリームが Node.js のイベント駆動設計をどう活用しているか、そしてそれがなぜデータ処理に有益かを説明している。
  B. It compares streams with other data-handling methods and recommends replacing all of them in production code.
     ストリームを他のデータ処理方法と比較し、本番コードではそれらをすべて置き換えることを推奨している。
  C. It describes how to write custom logic that listens to the `data` and `end` events step by step.
     `data` イベントと `end` イベントをリッスンするカスタムロジックの書き方を段階的に説明している。
  D. It introduces the history of Node.js and how its architecture changed to support large datasets over time.
     Node.js の歴史と、大規模なデータセットに対応するためにアーキテクチャがどう変わってきたかを紹介している。
  根拠：段落 7「These advantages make streams a powerful tool for building high-performance, scalable Node.js applications, particularly when working with large datasets or real-time data processing.」
  解説：本文は、ストリームがイベント駆動アーキテクチャと統合されること(段落 1・2)と、メモリ効率・応答時間・スケーラビリティという利点(段落 3〜7)を説明しています。他の方法をすべて置き換えるよう推奨する記述はなく、イベントリスナーの実装手順の解説もありません。Node.js の歴史についても触れていません。

Q3（vocabulary）正解 B（検証モデル B）
  設問の和訳：段落 4 の「incrementally」に最も近い意味はどれですか。
  設問：The word "incrementally" in paragraph 4 is closest in meaning to ...
  A. quickly
  B. little by little
  C. all at once
  D. in random order
  根拠：段落 4「Streams process data incrementally, consuming and processing data in chunks rather than loading the entire dataset into memory.」
  解説：「incrementally」は「少しずつ段階的に」という意味で、「little by little」が最も近いです。直後に「in chunks rather than loading the entire dataset」とあり、データを小さなかたまりで順に処理することを指します。「all at once」(一度に全部)はこの説明と逆で、「quickly」(速く)は速さ、「in random order」(順不同で)は順番の話で、どちらも「小さなかたまりで順に」という意味を表しません。

---- 本文の和訳 ----
### イベント駆動アーキテクチャ
(1) Node.js はイベント駆動アーキテクチャを基盤として成り立っており、そのためリアルタイム I/O に最適です。これは、入力が利用可能になり次第それを処理し、アプリケーションが出力を生成し次第それを送信するということです。ストリームはこの方式とシームレスに統合され、継続的なデータ処理を可能にします。
(2) ストリームは、重要な段階でイベントを発行することでこれを実現します。これらのイベントには、データ受信のシグナル(`data` イベント)やストリームの完了のシグナル(`end` イベント)があります。開発者はこれらのイベントをリッスンし、それに応じて独自のロジックを実行できます。このイベント駆動の性質により、ストリームは外部ソースからのデータ処理において非常に効率的になります。
### なぜストリームを使うのか
(3) ストリームには、他のデータ処理方法と比べて 3 つの主な利点があります。
(4) メモリ効率:ストリームはデータを段階的に処理します。データセット全体をメモリに読み込むのではなく、チャンク単位でデータを消費・処理します。これは大規模なデータセットを扱う際の大きな利点で、メモリ使用量を大幅に削減し、メモリに起因するパフォーマンス問題を防ぎます。
(5) 応答時間の改善:ストリームではデータを即座に処理できます。データのチャンクが届くと、ペイロードやデータセット全体の受信を待たずに処理できます。これによりレイテンシが減り、アプリケーション全体の応答性が向上します。
(6) リアルタイム処理のスケーラビリティ:チャンク単位でデータを扱うことで、Node.js のストリームは限られたリソースで大量のデータを効率的に処理できます。このスケーラビリティにより、ストリームは大量のデータをリアルタイムで処理するアプリケーションに最適です。
(7) これらの利点により、ストリームは高性能でスケーラブルな Node.js アプリケーションを構築するための強力なツールとなります。特に、大規模なデータセットやリアルタイムのデータ処理を扱う場合に有効です。

---- 用語集 ----
  - thrives on（段落 1）：〜によって栄える、〜を得意とする
  - seamlessly（段落 1）：シームレスに、途切れなく滑らかに
  - integrate with（段落 1）：〜と統合される、〜とうまく連携する
  - continuous（段落 1）：連続的な、途切れない
  - emitting（段落 2）：(イベントなどを)発行する、発する
  - accordingly（段落 2）：それに応じて
  - incrementally（段落 4）：少しずつ段階的に
  - chunks（段落 4）：(データの)かたまり、チャンク
  - dealing with（段落 4）：〜を扱う、〜に対処する
  - significantly（段落 4）：大幅に、著しく
  - payload（段落 5）：ペイロード(送受信されるデータの本体)
  - latency（段落 5）：遅延、待ち時間
  - responsiveness（段落 5）：応答性、反応の良さ
  - scalability（段落 6）：スケーラビリティ、拡張性
  - particularly（段落 7）：特に


========== 問題 3702：How To Use Streams（Normal・240 語）==========

Q1（main_idea）正解 A（検証モデル A）
  設問の和訳：この文章の主旨は何ですか。
  設問：What is the main idea of the passage?
  A. Streams process data piece by piece, which helps applications use less memory with large data.
     ストリームはデータを少しずつ処理するため、大きなデータを扱うアプリケーションのメモリ使用量を抑えられる。
  B. Streams compress large datasets before loading them, which helps applications send less data over networks.
     ストリームは大きなデータセットを読み込む前に圧縮するため、アプリケーションがネットワーク経由で送るデータ量を減らせる。
  C. Streams convert datasets into arrays in advance, which helps applications search data more quickly later.
     ストリームはデータセットを事前に配列へ変換するため、アプリケーションは後でデータをより速く検索できる。
  D. Streams cache entire datasets on disk first, which helps applications read files faster after restarts.
     ストリームはデータセット全体をまずディスクにキャッシュするため、アプリケーションは再起動後にファイルをより速く読み込める。
  根拠：段落 2「Streams offer a fundamentally different approach, allowing you to process data incrementally and optimize memory usage.」
  解説：段落 2 では、ストリームはデータを少しずつ処理してメモリ使用を最適化する、と述べています。圧縮、ディスクへのキャッシュ、事前の配列変換については本文で述べられておらず、いずれも誤りです。

Q2（detail）正解 C（検証モデル C）
  設問の和訳：段落 5 によると、すべての Node.js のストリームが `EventEmitter` を継承していることから、どのようなことが言えますか。
  設問：According to paragraph 5, what is true of all streams in Node.js because they inherit from `EventEmitter`?
  A. They are created only when a class fails to emit events.
     クラスがイベントを発行できないときにだけ作られる。
  B. They let an application build a full copy of its data.
     アプリケーションがデータの完全なコピーを作れるようにする。
  C. They can emit events while data is being processed.
     データの処理中にイベントを発行できる。
  D. They make the reading of network requests run faster than file access.
     ネットワークリクエストの読み取りをファイルアクセスより速く実行させる。
  根拠：段落 5「All streams in Node.js inherit from the `EventEmitter` class, allowing them to emit events at various stages of data processing.」
  解説：段落 5 によると、すべてのストリームは `EventEmitter` クラスを継承しており、データ処理のさまざまな段階でイベントを発行できます。完全なコピーの作成、ネットワークがファイルより速くなること、イベントを発行できない場合にのみ作られることは、本文に書かれていません。

Q3（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 2 の「daunting」に最も近い意味はどれですか。
  設問：The word "daunting" in paragraph 2 is closest in meaning to ...
  A. easy to replace
  B. cheap to run
  C. hard to face
  D. simple to explain
  根拠：段落 2「By handling data in manageable chunks, streams empower you to build scalable applications that can efficiently tackle even the most daunting datasets.」
  解説：「daunting」は「気が遠くなるような、手ごわい」という意味で、ここでは扱うのが難しい巨大なデータセットを指します。「hard to face」が最も近い意味です。「easy to replace」(置き換えやすい)・「cheap to run」(安く動かせる)・「simple to explain」(説明しやすい)は、どれも扱いやすいという向きの意味で、「even the most daunting datasets」(いちばん手ごわいデータセットでさえ)の文脈に合いません。

---- 本文の和訳 ----
### ストリームの使い方
(1) Node.js アプリケーションで大量のデータを扱うことは、諸刃の剣になりえます。大量のデータを処理できる能力は非常に便利ですが、パフォーマンスのボトルネックやメモリ枯渇を招くこともあります。従来、開発者はデータセット全体を一度にメモリへ読み込むことでこの課題に取り組んできました。このやり方は小さなデータセットでは直感的ですが、大きなデータ(ファイル、ネットワークリクエストなど)では非効率でリソースを大量に消費するものになります。
(2) ここで Node.js のストリームの出番です。ストリームはまったく異なるアプローチを提供し、データを少しずつ処理してメモリ使用量を最適化できます。扱いやすいチャンク単位でデータを処理することで、ストリームを使えば、非常に手ごわいデータセットでも効率的に処理できるスケーラブルなアプリケーションを構築できます。よく言われるように、「ストリームは時間にわたる配列」なのです。
(3) このガイドでは、ストリームの概念、歴史、API の概要に加えて、その使い方や運用に関するいくつかの推奨事項を紹介します。
### Node.js ストリームとは?
(4) Node.js のストリームは、アプリケーション内のデータフローを管理するための強力な抽象化を提供します。ファイルの読み書きやネットワークリクエストなど、大規模なデータセットの処理に優れており、パフォーマンスを損ないません。
(5) この方法は、データセット全体を一度にメモリへ読み込むやり方とは異なります。ストリームはデータをチャンク単位で処理し、メモリ使用量を大幅に削減します。Node.js のすべてのストリームは `EventEmitter` クラスを継承しており、データ処理のさまざまな段階でイベントを発行できます。これらのストリームは、読み取り可能、書き込み可能、またはその両方にでき、さまざまなデータ処理のシナリオに柔軟に対応できます。

---- 用語集 ----
  - double-edged sword（段落 1）：諸刃の剣(利点と欠点の両面を持つもの)
  - handy（段落 1）：便利な、役に立つ
  - bottlenecks（段落 1）：ボトルネック(処理全体の速度を制限する箇所)
  - exhaustion（段落 1）：枯渇、使い果たすこと
  - tackled（段落 1）：(問題・課題に)取り組んだ
  - intuitive（段落 1）：直感的な、わかりやすい
  - resource-intensive（段落 1）：リソースを大量に消費する
  - come in（段落 2）：登場する、役割を果たす
  - incrementally（段落 2）：少しずつ、段階的に
  - manageable（段落 2）：扱いやすい、無理なく処理できる
  - empower（段落 2）：(人)に~できる力を与える
  - daunting（段落 2）：気が遠くなるような、手ごわい
  - abstraction（段落 4）：抽象化(複雑な詳細を隠した扱いやすい仕組み)
  - excel at（段落 4）：~に優れている、~が得意である
  - compromising（段落 4）：損なう、犠牲にする
  - differs from（段落 5）：~と異なる
  - inherit from（段落 5）：~を継承する


========== 問題 3685：The V8 JavaScript Engine（Normal・314 語）==========

Q1（main_idea）正解 A（検証モデル A）
  設問の和訳：この文章の主旨は何ですか。
  設問：What is the main idea of this passage?
  A. V8 is Chrome's JavaScript engine, which also runs outside browsers and competes with other engines.
     V8 は Chrome の JavaScript エンジンで、ブラウザの外でも動作し、他のエンジンと競い合っている。
  B. V8 is a C++ standard, which every browser follows and which replaces ECMAScript in engines.
     V8 は C++ の標準規格で、すべてのブラウザが従っており、各エンジンで ECMAScript に取って代わる。
  C. V8 is Chrome's rendering engine, which provides the DOM and competes with other browsers' engines.
     V8 は Chrome のレンダリングエンジンで、DOM を提供し、他のブラウザのエンジンと競い合っている。
  D. V8 is a Node.js library, which Chrome adopted later and other browsers must now license.
     V8 は Node.js のライブラリで、Chrome が後から採用し、他のブラウザは今後ライセンスを受ける必要がある。
  根拠：段落 1「V8 is the name of the JavaScript engine that powers Google Chrome.」
  解説：文章全体で、V8 は Chrome の JavaScript エンジンであり、ブラウザから独立していて Node.js でも使われ、他のエンジンと性能を競っていると説明されています。V8 が DOM を提供するというのは誤りで、DOM はブラウザが提供します。V8 は Node.js のライブラリでもライセンスが必要なものでもなく、標準規格でもありません(規格は ECMAScript)。

Q2（detail）正解 A（検証モデル A）
  設問の和訳：段落 2 によると、V8 ではなくブラウザが提供するものは何ですか。
  設問：According to paragraph 2, what is supplied by the browser rather than by V8?
  A. The DOM and other APIs that form the runtime environment around the engine
     DOM と、エンジンを取り巻く実行環境を構成するその他の API
  B. The parser that reads JavaScript source code before the engine runs it
     エンジンが実行する前に JavaScript のソースコードを読み取るパーサー
  C. The engine that executes JavaScript code inside the Chrome browser itself
     Chrome ブラウザの内部で JavaScript コードを実行するエンジン
  D. The ECMAScript standard that defines how the JavaScript language should behave
     JavaScript 言語の振る舞いを定めている ECMAScript 標準
  根拠：段落 2「The DOM, and the other Web Platform APIs (they all makeup runtime environment) are provided by the browser.」
  解説：段落 2 では、DOM やその他の Web Platform API はブラウザが提供すると述べています。コードの解析と実行は V8 自身の役割で、ブラウザが提供するものではありません。ECMAScript は規格であり、ブラウザが供給するものではありません。

Q3（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 3 の「independent of」に最も近い意味はどれですか。
  設問：The phrase "independent of" in paragraph 3 is closest in meaning to ...
  A. not tied to or dependent on
  B. controlled directly by
  C. made exclusively for
  D. developed much earlier than
  根拠：段落 3「The cool thing is that the JavaScript engine is independent of the browser in which it's hosted.」
  解説：「independent of the browser」は、エンジンがブラウザに依存せず切り離されていることを表し、「not tied to or dependent on」が最も近いです。そのため V8 は Node.js でも使えるようになりました。「controlled directly by」(〜に直接制御される)と「made exclusively for」(〜専用に作られた)はブラウザに縛られるという逆の意味で、「developed much earlier than」(〜よりずっと前に作られた)は時期の話で、文脈に合いません。

Q4（inference）正解 A（検証モデル A）
  設問の和訳：筆者が V8 の実装の詳細を省いている理由について、何が推測できますか。
  設問：What can be inferred about why the author skips V8's implementation details?
  A. V8 internals change often, so an official source is a better place to learn them.
     V8 の内部は頻繁に変わるので、学ぶなら公式の情報源のほうがよい。
  B. V8 internals are written in C++, so beginners cannot follow them without expert help.
     V8 の内部は C++ で書かれているので、初心者は専門家の助けなしには理解できない。
  C. V8 internals are nearly identical to other engines, so explaining them would be repetitive.
     V8 の内部は他のエンジンとほぼ同じなので、説明すると繰り返しになる。
  D. V8 internals are kept secret, so only Google employees can read documentation about them.
     V8 の内部は秘密にされているので、Google の社員だけがそのドキュメントを読める。
  根拠：段落 12「they change over time, often radically」
  解説：筆者は実装の詳細を省く理由として、より権威あるサイト(V8 公式サイトなど)に載っていること、そして時間とともに、しばしば大きく変わることを挙げています。そこから、内部は変化が激しく公式情報を見るほうがよいと推測できます。内部が秘密だとも、他のエンジンとほぼ同じだとも、C++ が難しいからだとも書かれていません。

---- 本文の和訳 ----
### V8 JavaScript エンジン
(1) V8 は Google Chrome を動かしている JavaScript エンジンの名前です。Chrome でブラウジングしている間に、私たちの JavaScript を受け取って実行するのがこの V8 です。
(2) V8 は JavaScript エンジンであり、つまり JavaScript コードを解析して実行します。DOM やその他の Web Platform API(これらすべてが実行環境を構成します)は、ブラウザによって提供されます。
(3) 面白いのは、JavaScript エンジンが、それをホストしているブラウザから独立しているという点です。この重要な特徴が Node.js の台頭を可能にしました。V8 は 2009 年に Node.js を動かすエンジンとして選ばれ、Node.js の人気が爆発的に高まるにつれて、V8 は今や JavaScript で書かれた膨大な量のサーバーサイドコードを動かすエンジンになりました。
(4) Node.js のエコシステムは巨大で、V8 のおかげで、Electron のようなプロジェクトを通じてデスクトップアプリも動かしています。
### その他の JS エンジン
(5) 他のブラウザには、それぞれ独自の JavaScript エンジンがあります。
(6) Firefox には SpiderMonkey があります
(7) Safari には JavaScriptCore(Nitro とも呼ばれます)があります
(8) Edge はもともと Chakra をベースにしていましたが、最近では Chromium と V8 エンジンを使って作り直されました。
(9) そのほかにも多くのエンジンが存在します。
(10) これらのエンジンはすべて、ECMAScript とも呼ばれる ECMA ES-262 標準を実装しています。これは JavaScript が使っている標準規格です。
### パフォーマンスの追求
(11) V8 は C++ で書かれており、継続的に改善されています。移植性があり、Mac、Windows、Linux、その他いくつかのシステムで動作します。
(12) この V8 の紹介では、V8 の実装の詳細には触れません。詳細は、(V8 公式サイトなどの)より信頼できるサイトで見つけられますし、時間とともに、しばしば大きく変わるからです。
(13) V8 は、他の JavaScript エンジンと同じように、Web と Node.js のエコシステムを高速化するために常に進化しています。
(14) Web の世界では、何年も前からパフォーマンスを競う競争が続いており、私たち(ユーザーおよび開発者)は、この競争のおかげで年々より高速で最適化されたマシンを手に入れられ、大きな恩恵を受けています。

---- 用語集 ----
  - engine（段落 1）：エンジン(コードを解釈・実行するプログラム)
  - parses（段落 2）：構文解析する
  - runtime environment（段落 2）：実行環境
  - independent of（段落 3）：〜に依存しない、〜とは切り離された
  - hosted（段落 3）：(環境の中で)動かされている、ホストされている
  - exploded（段落 3）：急激に増えた、爆発的に広がった
  - ecosystem（段落 4）：エコシステム(関連するツールやライブラリ、コミュニティの総体)
  - thanks to（段落 4）：〜のおかげで
  - based on（段落 8）：〜に基づいている
  - implement（段落 10）：(仕様を)実装する
  - portable（段落 11）：移植可能な、複数の環境で動く
  - authoritative（段落 12）：信頼できる、権威のある
  - radically（段落 12）：根本的に、大幅に
  - evolving（段落 13）：進化している、発展し続けている
  - going on（段落 14）：続いている
  - optimized（段落 14）：最適化された


========== 問題 3640：Why should I avoid blocking the Event Loop and the Worker Pool?（Normal・308 語）==========

Q1（main_idea）正解 C（検証モデル C）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. To describe how Node.js loads modules and registers callbacks during startup before serving any client requests
     Node.js が起動時にモジュールを読み込み、クライアントリクエストを処理する前にコールバックを登録する方法を説明すること
  B. To compare Node.js threading with other server platforms in terms of throughput and security risks
     スループットとセキュリティリスクの観点から、Node.js のスレッドの扱いを他のサーバープラットフォームと比較すること
  C. To explain why keeping the Event Loop and Worker Pool free of long tasks matters for Node.js servers
     Node.js サーバーにとって、Event Loop と Worker Pool を長時間の処理で占有させないことがなぜ重要かを説明すること
  D. To argue that Node.js should replace its single Event Loop with several main threads to improve speed
     速度を向上させるために、Node.js は単一の Event Loop を複数のメインスレッドに置き換えるべきだと主張すること
  根拠：段落 2「This provides two motivations for blocking neither the Event Loop nor the Worker Pool:」
  解説：この文章は、Event Loop と Worker Pool をブロックすべきでない理由(性能とセキュリティの2点)を述べています。スレッドを増やすべきだという主張や他のプラットフォームとの比較は書かれていません。起動時の初期化は段落 6 で触れられるだけで、文章全体の目的ではありません。

Q2（detail）正解 D（検証モデル D）
  設問の和訳：段落 4 によると、悪意のあるクライアントはどのようにサーバーに害を与えることができますか。
  設問：According to paragraph 4, how could a malicious client harm a server?
  A. A client could open many idle network connections until the Event Loop runs out of available memory
     クライアントは多数のアイドル状態のネットワーク接続を開き、Event Loop が使えるメモリを使い果たさせることができる
  B. A client could overwrite callbacks registered at startup so that requests are redirected to its own server
     クライアントは起動時に登録されたコールバックを上書きし、リクエストを自分のサーバーへリダイレクトさせることができる
  C. A client could shut down the Worker Pool remotely, which forces Node.js to reload all of its modules
     クライアントは Worker Pool を遠隔で停止させ、Node.js にすべてのモジュールを再読み込みさせることができる
  D. A client could send crafted input that ties up threads, leaving other clients unserved and causing Denial of Service
     クライアントは細工した入力を送ってスレッドを占有し、他のクライアントを処理できない状態にして Denial of Service を引き起こすことができる
  根拠：段落 4「a malicious client could submit this "evil input", make your threads block, and keep them from working on other clients.」
  解説：段落 4 によると、悪意のあるクライアントが特定の「evil input」を送ってスレッドをブロックさせ、他のクライアントの処理を妨げることで Denial of Service 攻撃になります。コールバックの上書き、メモリ枯渇、Worker Pool の停止やモジュールの再読み込みについては、文章で述べられていません。

Q3（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 7 の「fulfill」に最も近い意味はどれですか。
  設問：The word "fulfill" in paragraph 7 is closest in meaning to ...
  A. cancel
  B. delay
  C. complete
  D. duplicate
  根拠：段落 7「The Event Loop will also fulfill the non-blocking asynchronous requests made by its callbacks, e.g., network I/O.」
  解説：ここでの「fulfill」は、コールバックが出した非同期リクエストを処理して完了させるという意味で、「complete」が最も近いです。キャンセル、遅延、複製の意味ではありません。

Q4（inference）正解 C（検証モデル C）
  設問の和訳：Event Loop 上で実行される非常に遅いコールバックについて、何が推測できますか。
  設問：What can be inferred about a very slow callback running on the Event Loop?
  A. Additional Event Loops would be created on demand to handle the requests coming from the other clients
     他のクライアントからのリクエストを処理するために、必要に応じて追加の Event Loop が作られる
  B. Node.js would automatically move that callback to the Worker Pool and keep handling new requests on time
     Node.js はそのコールバックを自動的に Worker Pool へ移し、新しいリクエストを遅れずに処理し続ける
  C. Requests from other clients would be stuck waiting until that callback completes its work on the thread
     他のクライアントからのリクエストは、そのコールバックがスレッド上で処理を終えるまで待たされる
  D. The slow callback would be skipped so that the initialization phase could finish on its normal schedule
     遅いコールバックはスキップされ、初期化フェーズが通常のスケジュールどおりに終わる
  根拠：段落 2「While a thread is blocked working on behalf of one client, it cannot handle requests from any other clients.」
  解説：段落 2 では、スレッドが1つのクライアントのためにブロックされている間は、他のクライアントのリクエストを処理できないと述べています。したがって、長いコールバックがあると他のリクエストは待たされると推測できます。自動で Worker Pool に移す、Event Loop を追加する、コールバックをスキップするといった仕組みは文章に書かれていません。

---- 本文の和訳 ----
### なぜ Event Loop と Worker Pool をブロックしてはいけないのか?
(1) Node.js は少数のスレッドで多数のクライアントを処理します。Node.js には2種類のスレッドがあります。1つは Event Loop(メインループ、メインスレッド、イベントスレッドなどとも呼ばれます)、もう1つは Worker Pool(スレッドプールとも呼ばれます)内の `k` 個の Worker です。
(2) スレッドがコールバック(Event Loop の場合)やタスク(Worker の場合)の実行に長い時間をかけているとき、そのスレッドは「ブロックされている」と言います。スレッドが1つのクライアントのために作業してブロックされている間は、他のクライアントからのリクエストを処理できません。このことから、Event Loop も Worker Pool もブロックすべきでない理由が2つあります。
(3) パフォーマンス: どちらかの種類のスレッドで重い処理を頻繁に行うと、サーバーのスループット(リクエスト数/秒)が低下します。
(4) セキュリティ: ある入力に対してスレッドの1つがブロックされる可能性がある場合、悪意のあるクライアントがこの「evil input」を送ってスレッドをブロックさせ、他のクライアントの処理を妨げることができます。これは Denial of Service 攻撃になります。
### Node の簡単なおさらい
(5) Node.js はイベント駆動アーキテクチャを採用しています。全体の調整を行う Event Loop と、負荷の高いタスクを扱う Worker Pool を持っています。
### Event Loop ではどのコードが実行されるのか?
(6) Node.js アプリケーションは起動すると、まず初期化フェーズを完了します。このフェーズでは、モジュールを `require` し、イベント用のコールバックを登録します。その後 Event Loop に入り、適切なコールバックを実行して、届いたクライアントのリクエストに応答します。このコールバックは同期的に実行され、完了後に処理を続けるための非同期リクエストを登録することがあります。これらの非同期リクエストのコールバックも Event Loop 上で実行されます。
(7) Event Loop は、コールバックが出したネットワーク I/O などのノンブロッキングの非同期リクエストも処理します。
(8) 要約すると、Event Loop はイベントに登録された JavaScript のコールバックを実行し、ネットワーク I/O のようなノンブロッキングの非同期リクエストを処理する役割も担っています。

---- 用語集 ----
  - aka（段落 1）：別名は、またの名を(also known as)
  - blocked（段落 2）：ブロックされた、処理が止まって他の作業ができない状態の
  - on behalf of（段落 2）：〜のために、〜の代わりに
  - heavyweight（段落 3）：負荷の大きい、重い
  - throughput（段落 3）：スループット(単位時間あたりの処理量)
  - suffer（段落 3）：悪影響を受ける、低下する
  - malicious（段落 4）：悪意のある
  - Denial of Service（段落 4）：サービス拒否(サービスを正常に利用できなくする攻撃)
  - orchestration（段落 5）：全体の調整・制御
  - expensive（段落 5）：(処理の)負荷が高い、コストのかかる
  - initialization（段落 6）：初期化
  - responding to（段落 6）：〜に応答する、対応する
  - synchronously（段落 6）：同期的に
  - fulfill（段落 7）：(要求を)処理して完了させる


========== 問題 3675：Differences between Node.js and the Browser（Normal・381 語）==========

Q1（main_idea）正解 B（検証モデル B）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. It argues that frontend developers should switch to Node.js because its syntax is simpler than browser JavaScript.
     フロントエンド開発者は、構文が簡単なので、ブラウザ用 JavaScript より Node.js に移行すべきだと主張している。
  B. It describes how building with JavaScript differs between Node.js and the browser despite the shared language.
     両方が同じ言語を使っているにもかかわらず、Node.js とブラウザでは JavaScript での開発がどう異なるかを説明している。
  C. It introduces the ES module system and explains why CommonJS has been removed from modern Node.js.
     ES モジュールシステムを紹介し、現代の Node.js から CommonJS が削除された理由を説明している。
  D. It explains how to migrate browser code to Node.js by replacing Web Platform APIs with built-in modules.
     Web Platform API を組み込みモジュールに置き換えて、ブラウザ用のコードを Node.js に移行する方法を説明している。
  根拠：段落 1「Despite the fact that it's always JavaScript, there are some key differences that make the experience radically different.」
  解説：この文章は、Node.js もブラウザも JavaScript を使うが、開発体験を大きく変える重要な違いがある、と述べ、その違いを順に説明しています。Node.js への切り替えを勧めているわけではなく、移行手順の解説でもありません。また、CommonJS は削除されておらず、Node.js は CommonJS と ES モジュールの両方をサポートしています。

Q2（detail）正解 A（検証モデル A）
  設問の和訳：段落 7 によると、ブラウザ環境と比べた Node.js 環境の利点は何ですか。
  設問：According to paragraph 7, what is an advantage of the Node.js environment over the browser environment?
  A. Developers can usually determine the Node.js version that runs their app, unlike with browsers.
     開発者は通常、自分のアプリを動かす Node.js のバージョンを決められる。これはブラウザとは異なる。
  B. Developers cannot choose a Node.js version, because the browser vendor decides which release is supported.
     ブラウザのベンダーがサポートするリリースを決めるので、開発者は Node.js のバージョンを選べない。
  C. Node.js apps must run on every version released since v12 because users pick their own runtime.
     ユーザーが自分でランタイムを選ぶので、Node.js アプリは v12 以降にリリースされたすべてのバージョンで動かなければならない。
  D. Node.js gives developers control over which browser their visitors use when opening the application.
     Node.js では、訪問者がアプリケーションを開くときに使うブラウザを開発者が制御できる。
  根拠：段落 7「Unless you are building an open source application that anyone can deploy anywhere, you know which version of Node.js you will run the application on.」
  解説：段落 7 では、オープンソースで誰でもどこにでもデプロイできるアプリでない限り、アプリを動かす Node.js のバージョンを開発者が把握している、と述べています。訪問者が使うブラウザを選べないブラウザ環境との対比です。ユーザーがランタイムを選ぶという記述や、ブラウザのベンダーが Node.js のバージョンを決めるという記述は本文にありません。また、訪問者のブラウザを開発者が制御できるとも書かれていません。

Q3（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 8 の「stuck with」に最も近い意味はどれですか。
  設問：The phrase "stuck with" in paragraph 8 is closest in meaning to ...
  A. forced to keep using
  B. able to replace
  C. pleased to try
  D. slow to learn
  根拠：段落 8「sometimes on the web you are stuck with using older JavaScript / ECMAScript releases」
  解説：ブラウザの更新は遅いことがあるため、Web では古い JavaScript / ECMAScript のリリースを使い続けるしかない場合がある、という文脈です。したがって「stuck with」は「(望まなくても)使い続けるしかない」の意味で、「forced to keep using」が最も近いです。「able to replace」(置き換えられる)は逆の意味で、「pleased to try」(喜んで試す)は望んで使う意味、「slow to learn」(覚えるのが遅い)は学ぶ速さの話で、どれも「仕方なく使い続ける」という文脈に合いません。

Q4（inference）正解 D（検証モデル D）
  設問の和訳：Node.js 開発で Babel を使うことについて、何が推測できますか。
  設問：What can be inferred about using Babel in Node.js development?
  A. Babel cannot be installed in Node.js projects because it depends on browser-only objects such as `document`.
     Babel は `document` などブラウザ専用のオブジェクトに依存しているので、Node.js プロジェクトにはインストールできない。
  B. Node.js projects need Babel mainly to add support for the `require()` function in older runtimes.
     Node.js プロジェクトで Babel が必要になるのは、主に古いランタイムで `require()` 関数をサポートするためである。
  C. Node.js always runs older ES5 code, so newer syntax must be avoided in most server projects.
     Node.js は常に古い ES5 のコードを実行するので、ほとんどのサーバープロジェクトでは新しい構文を避けなければならない。
  D. Code written for a Node.js version that supports modern syntax can usually run without conversion to ES5.
     モダンな構文をサポートするバージョンの Node.js 向けに書いたコードは、通常 ES5 に変換しなくても動く。
  根拠：段落 8「You can use Babel to transform your code to be ES5-compatible before shipping it to the browser, but in Node.js, you won't need that.」
  解説：段落 7 と 8 から、Node.js では自分が使うバージョンを把握しており、そのバージョンがサポートするモダンな JavaScript をすべて書けることがわかります。そのため、ブラウザ向けに行うような ES5 への変換(Babel)は Node.js では不要だと推測できます。Babel が Node.js にインストールできないとは書かれていません。また、Babel の目的は `require()` のサポートではありません。Node.js が常に ES5 を実行するという記述も誤りです。

---- 本文の和訳 ----
### Node.js とブラウザの違い
(1) ブラウザも Node.js も、プログラミング言語として JavaScript を使います。ブラウザで動くアプリを作ることと、Node.js アプリケーションを作ることは、まったく別物です。常に JavaScript であるにもかかわらず、開発体験を根本的に変えてしまう重要な違いがいくつかあります。
(2) JavaScript を幅広く使っているフロントエンド開発者の視点から見ると、Node.js アプリには大きな利点があります。フロントエンドもバックエンドも、すべてを 1 つの言語でプログラミングできる快適さです。
(3) これは大きなチャンスです。プログラミング言語を十分に深く習得するのがどれほど難しいかは誰もが知っていますし、クライアントでもサーバーでも、Web に関する作業すべてに同じ言語を使うことで、あなたは独自の有利な立場に立てるからです。
(4) 変わるのはエコシステムです。
(5) ブラウザでは、多くの場合、DOM や Cookie のような他の Web Platform API を操作することになります。もちろん、これらは Node.js には存在しません。`document` や `window`、その他ブラウザが提供するすべてのオブジェクトは使えません。
(6) 逆に、ブラウザには、ファイルシステムへのアクセス機能のように、Node.js がモジュールを通じて提供している便利な API の数々がありません。
(7) もう 1 つ大きな違いは、Node.js では環境を自分で制御できることです。誰でもどこにでもデプロイできるオープンソースのアプリケーションを作っている場合を除き、アプリケーションをどのバージョンの Node.js で動かすかはわかっています。訪問者がどのブラウザを使うかを選べないブラウザ環境と比べると、これはとても好都合です。
(8) つまり、使っている Node.js のバージョンがサポートする最新の ES2015+ JavaScript を、すべて書くことができます。JavaScript は進化が速い一方、ブラウザは更新がやや遅いことがあるため、Web では古い JavaScript / ECMAScript のリリースを使い続けるしかない場合もあります。ブラウザに配布する前に Babel を使ってコードを ES5 互換に変換することもできますが、Node.js ではその必要はありません。
(9) もう 1 つの違いは、Node.js が CommonJS と ES モジュールの両方のモジュールシステムをサポートしていること(Node.js v12 以降)です。一方ブラウザでは、ES Modules 標準の実装が進み始めたところです。
(10) 実際には、Node.js では `require()` と `import` の両方を使えますが、ブラウザでは `import` しか使えないということです。

---- 用語集 ----
  - Despite the fact that（段落 1）：〜という事実にもかかわらず
  - radically（段落 1）：根本的に、まったく
  - perspective（段落 2）：視点、立場
  - extensively（段落 2）：幅広く、多用して
  - ecosystem（段落 4）：エコシステム(ライブラリ・ツール・API などを含む環境全体)
  - interacting with（段落 5）：〜を操作する、〜とやり取りする
  - deploy（段落 7）：デプロイする、展開する
  - luxury（段落 7）：(めったにない)恵まれた自由、余裕
  - convenient（段落 7）：都合が良い、便利な
  - upgrade（段落 8）：(新しいバージョンに)更新する
  - stuck with（段落 8）：〜を使い続けるしかない、〜から逃れられない
  - transform（段落 8）：変換する
  - shipping（段落 8）：提供する、リリースして届ける
  - implemented（段落 9）：実装する
  - In practice（段落 10）：実際には、現実的には
  - limited to（段落 10）：〜だけに限られる


========== 問題 3708：The dual-package hazard（Hard・207 語）==========

Q1（main_idea）正解 B（検証モデル B）
  設問の和訳：この文章の主旨は何ですか。
  設問：What is the main idea of this passage?
  A. Transpilation tools like Babel create duplicate packages that break CommonJS and ES module builds.
     Babel のようなトランスパイルツールは、CommonJS と ES モジュールのビルドを壊す重複パッケージを作り出す。
  B. Loading the same package as both CommonJS and ES module copies can cause confusing bugs.
     同じパッケージが CommonJS と ES モジュールの両方のコピーとして読み込まれると、紛らわしいバグを引き起こすことがある。
  C. Node.js cannot load a package that provides both CommonJS and ES module sources at all.
     Node.js は、CommonJS と ES モジュールの両方のソースを提供するパッケージをまったく読み込めない。
  D. Applications should intentionally load two copies of a package to compare their exports safely.
     アプリケーションは、エクスポートを安全に比較するために、パッケージの2つのコピーを意図的に読み込むべきである。
  根拠：段落 1「there is a risk of certain bugs if both instances of the package get loaded」
  解説：この文章は、CommonJS と ES モジュールの両方を提供するパッケージの両方のインスタンスが読み込まれると、バグのリスクがあるという「デュアルパッケージハザード」を説明しています。Node.js が読み込めないとは書かれておらず、意図的に2つ読み込むべきだという記述もありません(むしろ意図的に読み込むことはまれだと述べています)。Babel などのツールが重複パッケージを作るとも述べておらず、むしろ Babel などを使った場合の挙動は利用者に馴染みがあるものとして対比されています。

Q2（detail）正解 D（検証モデル D）
  設問の和訳：段落 2 によると、パッケージの main export がコンストラクタで、2つのコピーのインスタンスを `instanceof` で比較した場合、何が起こりますか。
  設問：According to paragraph 2, what happens if the package main export is a constructor and instances from the two copies are compared with `instanceof`?
  A. The comparison throws an error because the two copies use different module formats.
     2つのコピーは異なるモジュール形式を使っているため、その比較はエラーをスローする。
  B. The comparison returns `true` only if the package was loaded through `require`.
     その比較は、パッケージが `require` で読み込まれた場合にのみ `true` を返す。
  C. The comparison returns `true` because both copies share the same constructor internally.
     2つのコピーは内部的に同じコンストラクタを共有しているため、その比較は `true` を返す。
  D. Comparing objects made by the two separate copies with `instanceof` gives a false result.
     2つの別々のコピーで作られたオブジェクトを `instanceof` で比較すると、false という結果になる。
  根拠：段落 2「an `instanceof` comparison of instances created by the two copies returns `false`」
  解説：段落 2 によると、パッケージの main export がコンストラクタの場合、2つのコピーで作られたインスタンスの `instanceof` 比較は `false` を返します。エラーがスローされるとは書かれていません。また `require` で読み込んだ場合にだけ `true` になるわけでも、コンストラクタを共有しているわけでもありません。コピーが別々だからこそ `false` になります。

Q3（vocabulary）正解 B（検証モデル B）
  設問の和訳：段落 1 の「intermixing」に最も近い意味はどれですか。
  設問：The word "intermixing" in paragraph 1 is closest in meaning to ...
  A. keeping the two module systems isolated
  B. using together within the same program
  C. converting code from one format into another
  D. replacing one module system with the other
  根拠：段落 1「This hazard can happen because Node.js supports intermixing CommonJS and ES modules」
  解説：「intermixing」は「混ぜて使うこと」を意味し、ここでは CommonJS と ES モジュールを同じプログラム内で一緒に使うことを指します。この混在があるからこそ、アプリケーションが一方を、依存パッケージがもう一方を読み込む状況が起こり得ます。変換、置き換え、分離といった意味ではありません。

---- 本文の和訳 ----
### デュアルパッケージハザード
(1) アプリケーションが CommonJS と ES モジュールの両方のソースを提供するパッケージを使っている場合、そのパッケージの両方のインスタンスが読み込まれると、特定のバグが発生するリスクがあります。この可能性は、`const pkgInstance = require('pkg')` で作成される `pkgInstance` が、`import pkgInstance from 'pkg'`(または `'pkg/module'` のような別のメインパス)で作成される `pkgInstance` と同一ではないという事実に由来します。これが「デュアルパッケージハザード」であり、同じパッケージの2つのインスタンスが同じ実行環境内で読み込まれる可能性があります。アプリケーションやパッケージが両方のインスタンスを意図的に直接読み込むことは考えにくいものの、アプリケーションが一方のコピーを読み込み、そのアプリケーションの依存パッケージがもう一方のコピーを読み込むというのはよくあることです。このハザードは、Node.js が CommonJS と ES モジュールの混在をサポートしているために起こり得ますし、予期しない、わかりにくい挙動につながることがあります。
(2) パッケージの main export がコンストラクタの場合、2つのコピーで作られたインスタンスを `instanceof` で比較すると `false` が返ります。また export がオブジェクトの場合、一方に追加されたプロパティ(`pkgInstance.foo = 3` など)はもう一方には存在しません。これは、すべて CommonJS、またはすべて ES モジュールの環境で `import` 文や `require` 文が動作する方法とは異なるため、ユーザーを驚かせます。また、Babel や `esm` のようなツールでトランスパイルを使う場合にユーザーが慣れている挙動とも異なります。

---- 用語集 ----
  - instances（段落 1）：インスタンス(実体として生成されたもの)
  - comes from（段落 1）：~に由来する、~から生じる
  - dual package hazard（段落 1）：デュアルパッケージハザード(同一パッケージの2つのコピーが読み込まれることで起きる問題)
  - hazard（段落 1）：危険、リスクの原因
  - runtime environment（段落 1）：実行環境
  - intentionally（段落 1）：意図的に
  - dependency（段落 1）：依存パッケージ、依存先
  - intermixing（段落 1）：混在させて使うこと
  - lead to（段落 1）：~につながる、~を引き起こす
  - constructor（段落 2）：コンストラクタ(オブジェクトを生成する関数やクラス)
  - differs from（段落 2）：~と異なる
  - familiar with（段落 2）：~に慣れている、~をよく知っている
  - transpilation（段落 2）：トランスパイル(ソースコードを別の形式のコードに変換すること)


========== 問題 3698：ABI Stability（Hard・323 語）==========

Q1（main_idea）正解 B（検証モデル B）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. It explains how to write header files so that compilers can generate faster machine code.
     コンパイラがより高速な機械語を生成できるように、ヘッダーファイルをどう書くかを説明している。
  B. It explains what an ABI is and who must work to keep it compatible across compiled programs.
     ABIとは何か、そしてコンパイル済みのプログラム間で互換性を保つために誰が取り組まなければならないかを説明している。
  C. It compares ABIs with APIs to argue that source-level compatibility matters more for applications.
     ABIとAPIを比較し、アプリケーションにとってはソースレベルの互換性のほうが重要だと主張している。
  D. It describes how compiler vendors should version their tools to avoid breaking older applications.
     古いアプリケーションを壊さないように、コンパイラベンダーがツールのバージョンをどう付けるべきかを説明している。
  根拠：段落 1「An Application Binary Interface (ABI) is a way for programs to call functions and use data structures from other compiled programs.」
  解説：文章はまずABIの定義を述べ、その後、互換性を保つ責任がコンパイラとヘッダーファイルを管理するチームにあることを説明しています。ヘッダーの書き方による高速化やバージョン付けの方法は述べられていません。また、ABIをAPIのコンパイル後の形と説明していますが、ソースレベルの互換性のほうが重要だという主張はしていません。

Q2（detail）正解 B（検証モデル B）
  設問の和訳：段落 3 によると、ABIの互換性を確保するためにコンパイラは何をしなければなりませんか。
  設問：According to paragraph 3, what must compilers do to help ensure ABI compatibility?
  A. Compilers must recompile the ABI provider automatically whenever an application using the ABI is built later.
     コンパイラは、ABIを使うアプリケーションが後でビルドされるたびに、ABI提供側を自動的に再コンパイルしなければならない。
  B. Compilers from different versions or vendors must generate identical binary interfaces for identical header contents.
     異なるバージョンやベンダーのコンパイラは、同一内容のヘッダーから同一のバイナリインターフェースを生成しなければならない。
  C. Each compiler vendor must publish its own headers so that applications compile against a vendor-specific ABI.
     各コンパイラベンダーは、アプリケーションがベンダー固有のABIに対してコンパイルされるよう、独自のヘッダーを公開しなければならない。
  D. Compilers must warn the header maintainers whenever a change to a header file alters the resulting ABI.
     コンパイラは、ヘッダーファイルの変更によって結果のABIが変わるたびに、ヘッダーの管理者へ警告しなければならない。
  根拠：段落 3「Different versions of the compiler, perhaps provided by different vendors, must all produce the same ABI from a header file with a certain content」
  解説：段落 3 によると、異なるバージョンや異なるベンダーのコンパイラは、ある内容のヘッダーファイルから必ず同じABIを生成しなければなりません。ベンダー固有のヘッダー、提供側の自動再コンパイル、ヘッダー管理者への警告については、文章に書かれていません。

Q3（vocabulary）正解 B（検証モデル B）
  設問の和訳：段落 4 の「render」に最も近い意味はどれですか。
  設問：The word "render" in paragraph 4 is closest in meaning to ...
  A. provide or submit
  B. cause to become
  C. display on a screen
  D. convert into another format
  根拠：段落 4「Changes to the header files can be made, but the nature of the changes has to be closely tracked to ensure that, upon compilation, the ABI does not change in a way that will render existing users of the ABI incompatible with the new version.」
  解説：「render existing users of the ABI incompatible」は「既存のユーザーを互換性のない状態にする」という意味で、render は「(ある状態)にする」の意味です。画面に表示する、形式を変換する、提供するといった意味は、この文脈には合いません。

Q4（inference）正解 C（検証モデル C）
  設問の和訳：段落 4 から、ヘッダーファイルの変更について何が推測できますか。
  設問：What can be inferred from paragraph 4 about changes to header files?
  A. Compilers alone are responsible for keeping the ABI stable, so header maintainers need no tracking.
     ABIを安定に保つ責任はコンパイラだけにあるので、ヘッダーの管理者が変更を追跡する必要はない。
  B. Header files cannot be changed at all once the ABI has been compiled and released to users.
     ABIが一度コンパイルされ利用者に公開されたら、ヘッダーファイルはまったく変更できない。
  C. Some header changes can be made safely, as long as existing users of the ABI stay compatible.
     既存のABI利用者が互換性を保てる限り、ヘッダーの変更のなかには安全に行えるものがある。
  D. Any change to a header file forces every existing user of the ABI to recompile their programs.
     ヘッダーファイルを変更すると、既存のABI利用者はすべて自分のプログラムを再コンパイルせざるを得なくなる。
  根拠：段落 4「Changes to the header files can be made, but the nature of the changes has to be closely tracked」
  解説：段落 4 は、ヘッダーの変更は可能だが、ABIが既存の利用者を非互換にしないよう変更の性質を注意深く追跡する必要がある、と述べています。つまり、互換性を壊さない変更もあると推測できます。変更が一切できないという記述はありません。責任はコンパイラだけでなく、ヘッダーを管理するチームにも残っています。また、すべての変更で再コンパイルが必要になるとも書かれていません。

---- 本文の和訳 ----
### ABIの安定性
### はじめに
(1) アプリケーションバイナリインターフェース(ABI)とは、プログラムが他のコンパイル済みプログラムの関数を呼び出したりデータ構造を使ったりするための方法です。これは、アプリケーションプログラミングインターフェース(API)をコンパイルした形にあたります。言い換えれば、アプリケーションが目的のタスクを実行できるようにするクラス、関数、データ構造、列挙型、定数を記述したヘッダーファイルは、コンパイルによって、ABIの提供側がコンパイル時に用いたアドレス、期待されるパラメータ値、メモリ構造のサイズとレイアウトの集合に対応します。
(2) ABIを使うアプリケーションは、利用可能なアドレス、期待されるパラメータ値、メモリ構造のサイズとレイアウトが、ABI提供側のコンパイル時のものと一致するようにコンパイルされなければなりません。これは通常、ABI提供側が提供するヘッダーに対してコンパイルすることで実現されます。
(3) ABIの提供側とABIの利用側は、異なる時期に、異なるバージョンのコンパイラでコンパイルされる可能性があるため、ABIの互換性を確保する責任の一部はコンパイラにあります。異なるバージョンのコンパイラは、場合によっては異なるベンダーが提供するものであっても、ある内容のヘッダーファイルからすべて同じABIを生成しなければなりません。また、ABIを使うアプリケーションに対しては、ヘッダーに記述されたAPIに、そのヘッダーの記述から生じるABIの規約に従ってアクセスするコードを生成しなければなりません。最近のコンパイラは、コンパイルするアプリケーションのABI互換性を壊さないという点で、かなり優れた実績を持っています。
(4) ABIの互換性を確保するための残りの責任は、APIを提供するヘッダーファイルを保守するチームにあります。そのAPIはコンパイルされると、安定を保つべきABIになります。ヘッダーファイルを変更することはできますが、コンパイル時にABIが、既存のABI利用者を新しいバージョンと互換性のない状態にするような形で変わらないよう、変更の性質を注意深く追跡する必要があります。

---- 用語集 ----
  - In other words（段落 1）：言い換えれば
  - enumerations（段落 1）：列挙型(enum)
  - by way of（段落 1）：〜を経由して、〜によって
  - layouts（段落 1）：(メモリ上の)配置、レイアウト
  - agree with（段落 2）：〜と一致する
  - accomplished（段落 2）：達成される、成し遂げられる
  - a portion of（段落 3）：〜の一部
  - compatibility（段落 3）：互換性
  - lies with（段落 3）：〜にある、〜が負う
  - vendors（段落 3）：ベンダー、供給元の企業
  - conventions（段落 3）：規約、取り決め
  - resulting from（段落 3）：〜から生じる
  - track record（段落 3）：実績
  - remaining（段落 4）：残りの
  - upon（段落 4）：〜の際に、〜するとすぐに
  - render（段落 4）：(ある状態に)する


========== 問題 3700：Backpressuring in Streams（Hard・213 語）==========

Q1（detail）正解 D（検証モデル D）
  設問の和訳：段落 1 によると、`backpressure` とは何ですか。
  設問：According to paragraph 1, what is `backpressure`?
  A. It describes data being copied twice when the source and receiver use different transfer protocols.
     データ源と受信側が異なる転送プロトコルを使うときに、データが二重にコピーされる現象を指す。
  B. It describes data being lost when the sender transfers information too slowly to the receiver.
     送信側が受信側へ情報を転送するのが遅すぎるために、データが失われる現象を指す。
  C. It describes a buffer becoming empty because the receiving side processes data too quickly.
     受信側の処理が速すぎるためにバッファが空になる現象を指す。
  D. It describes data piling up behind a buffer when the receiver is slower than the source.
     受信側がデータ源より遅いとき、バッファの後ろにデータが滞留する現象を指す。
  根拠：段落 1「When the receiving end of the transfer has complex operations, or is slower for whatever reason, there is a tendency for data from the incoming source to accumulate, like a clog.」
  解説：段落 1 では、受信側が複雑な処理をしていたり遅かったりすると、入ってくるデータが詰まりのように蓄積すると説明しています。データ損失、バッファが空になること、二重コピーについては述べられていません。

Q2（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 2 の「flow control」に最も近い意味はどれですか。
  設問：The phrase "flow control" in paragraph 2 is closest in meaning to ...
  A. a process for storing data permanently
  B. a method that speeds up the source
  C. a way of managing the movement of data
  D. a tool for compressing large buffers
  根拠：段落 2「Different communities have resolved this issue uniquely to their programs, Unix pipes and TCP sockets are good examples of this, and are often referred to as flow control.」
  解説：段落 2 では、データを一方から他方へ円滑に流すための仕組みが必要だと述べ、それが「flow control」と呼ばれると説明しています。したがって「a way of managing the movement of data」(データの移動を管理する方法)が最も近い意味です。「a process for storing data permanently」(データを永続的に保存する処理)・「a method that speeds up the source」(送り元を速くする方法)・「a tool for compressing large buffers」(大きなバッファを圧縮する道具)は、データを円滑に流すための仕組みという説明に合いません。

Q3（main_idea）正解 C（検証モデル C）
  設問の和訳：このガイドの主な目的は何ですか。
  設問：What is the main purpose of this guide?
  A. To list every API for creating streams and explain how each one works.
     ストリームを作成するすべての API を列挙し、それぞれの仕組みを説明すること。
  B. To introduce the basic definition of `Buffer` and `EventEmitters` to new users.
     新しいユーザーに `Buffer` と `EventEmitters` の基本的な定義を紹介すること。
  C. To explain how streams deal with backpressure and then suggest best practices.
     ストリームがバックプレッシャーにどう対処するかを説明し、そのうえでベストプラクティスを提案すること。
  D. To compare Node.js streams with Unix pipes and TCP sockets in detail.
     Node.js のストリームを Unix パイプや TCP ソケットと詳しく比較すること。
  根拠：段落 3「The purpose of this guide is to further detail what backpressure is, and how exactly streams address this in Node.js' source code.」
  解説：段落 3 によると、このガイドの目的はバックプレッシャーとは何か、ストリームがそれにどう対処するかを詳述することで、後半ではベストプラクティスを紹介します。Unix パイプ等は例として触れられるだけで、比較が目的ではありません。`Buffer` などは前提知識とされており、全 API の列挙も述べられていません。

---- 本文の和訳 ----
### ストリームにおけるバックプレッシャー
(1) データ処理の際に発生する一般的な問題があり、`backpressure` と呼ばれます。これは、データ転送中にバッファの後ろにデータが蓄積することを表します。転送の受信側が複雑な処理を行っている場合や、何らかの理由で遅い場合、入ってくるデータ源からのデータが詰まりのように蓄積する傾向があります。
(2) この問題を解決するには、あるデータ源から別のデータ源へ円滑にデータが流れるようにするための委任の仕組みが整っている必要があります。さまざまなコミュニティがこの問題を各自のプログラムに合わせて独自に解決してきました。Unix パイプや TCP ソケットがその良い例で、これらはしばしばフロー制御と呼ばれます。Node.js では、ストリームが採用された解決策です。
(3) このガイドの目的は、バックプレッシャーとは何か、そして Node.js のソースコードの中でストリームがこれにどのように対処しているかを、さらに詳しく説明することです。ガイドの後半では、ストリームを実装する際に、アプリケーションのコードを安全かつ最適化された状態にするための推奨ベストプラクティスを紹介します。
(4) Node.js における `backpressure`、`Buffer`、`EventEmitters` の一般的な定義について、多少の知識があることを前提としています。また、`Stream` の使用経験も多少あるものとします。これらのドキュメントを読んだことがない場合は、まず API ドキュメントに目を通しておくとよいでしょう。このガイドを読みながら理解を深める助けになります。

---- 用語集 ----
  - backpressure（段落 1）：バックプレッシャー(受信側が遅いためにデータが滞留する現象)
  - buildup（段落 1）：蓄積、たまること
  - buffer（段落 1）：バッファ(データを一時的に保持する領域)
  - tendency（段落 1）：傾向
  - accumulate（段落 1）：蓄積する、たまる
  - clog（段落 1）：詰まり
  - delegation system（段落 2）：処理を分担・委任する仕組み
  - in place（段落 2）：用意されて、整って
  - ensure（段落 2）：確実にする、保証する
  - referred to as（段落 2）：〜と呼ばれる
  - flow control（段落 2）：フロー制御(データの流れを調整する仕組み)
  - adopted（段落 2）：採用された
  - address（段落 3）：(問題に)対処する
  - best practices（段落 3）：ベストプラクティス、最良の慣行
  - optimized（段落 3）：最適化された
  - familiarity（段落 4）：よく知っていること、精通
  - read through（段落 4）：通読する
  - take a look at（段落 4）：〜を見てみる


========== 問題 3825：Builds, Stages, Jobs, and Phases（Normal・221 語）==========

Q1（main_idea）正解 A（検証モデル A）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. It defines key Travis CI terms and explains when a build counts as broken.
     Travis CI の重要な用語を定義し、ビルドがどのような場合に壊れたとみなされるかを説明している。
  B. It lists the programming languages that Travis CI can test in each build.
     Travis CI が各ビルドでテストできるプログラミング言語を一覧にしている。
  C. It shows how to write a configuration file that runs jobs in parallel stages.
     ジョブを並列のステージで実行する設定ファイルの書き方を示している。
  D. It compares Travis CI with other services by how quickly their jobs finish.
     ジョブの完了の速さによって Travis CI を他のサービスと比較している。
  根拠：段落 1「In the Travis CI documentation, some common words have specific meanings:」
  解説：この文章は build、stage、job、phase といった用語の意味を定義し、その後「Broken Builds」で壊れたビルドの条件を説明しています。設定ファイルの書き方、他サービスとの比較、対応言語の一覧は本文に書かれていません。

Q2（detail）正解 D（検証モデル D）
  設問の和訳：本文によると、`script` フェーズのコマンドが 0 以外の終了コードを返すとどうなりますか。
  設問：According to the passage, what happens when a command in the `script` phase returns a non-zero exit code?
  A. The job skips its remaining phases and is marked passed with a warning.
     ジョブは残りのフェーズを飛ばし、警告付きで passed とされる。
  B. The job is canceled automatically and the whole build is restarted.
     ジョブは自動的にキャンセルされ、ビルド全体が再開される。
  C. The job stops immediately and is given the errored state right away.
     ジョブはすぐに停止し、ただちに errored 状態になる。
  D. The job keeps going to the end, and its state becomes failed.
     ジョブは最後まで続行し、その状態は failed になる。
  根拠：段落 8「failed - a command in the `script` phase returned a non-zero exit code.」
  解説：段落 8 によると、`script` フェーズのコマンドが 0 以外の終了コードを返すと failed になり、ジョブは完了するまで実行を続けます。すぐに停止して errored になるのは `before_install`、`install`、`before_script` フェーズの場合(段落 7)です。自動キャンセルや警告付きの passed については本文に書かれていません。

Q3（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 4 の「carries out」に最も近い意味はどれですか。
  設問：The phrase "carries out" in paragraph 4 is closest in meaning to ...
  A. delays
  B. copies
  C. performs
  D. removes
  根拠：段落 4「then carries out a series of phases such as compiling your code, running tests, etc.」
  解説：「carries out」は「〜を実行する」という意味です。ここではジョブがコンパイルやテストなどの一連のフェーズを実行することを表しており、「performs」が最も近い意味です。「delays」(遅らせる)・「copies」(写す)・「removes」(取り除く)では、ジョブがフェーズを順に行うという文脈に合いません。

---- 本文の和訳 ----
### ビルド、ステージ、ジョブ、フェーズ
(1) Travis CI のドキュメントでは、いくつかの一般的な単語が特定の意味で使われています。
(2) build - 順番に実行されるジョブのグループ。たとえば、1つのビルドに2つのジョブがあり、それぞれが異なるバージョンのプログラミング言語でプロジェクトをテストする場合があります。ビルドは、すべてのジョブが終了した時点で終了します。
(3) stage - 複数のステージで構成される順次的なビルドプロセスの一部として、並列に実行されるジョブのグループ。
(4) job - リポジトリを仮想環境にクローンし、その後、コードのコンパイルやテストの実行など、一連のフェーズを実行する自動化されたプロセス。`script` フェーズの戻りコードが 0 以外の場合、ジョブは失敗します。
(5) phase - ジョブを構成する順次的なステップ。たとえば、`install` フェーズは `script` フェーズの前に来て、`script` フェーズは任意の `deploy` フェーズの前に来ます。
### 壊れたビルド
(6) ビルドは、そのジョブの1つ以上が passed 以外の状態で完了した場合に、壊れている(broken)とみなされます。
(7) errored - `before_install`、`install`、`before_script` フェーズのコマンドが 0 以外の終了コードを返した。ジョブはただちに停止します。
(8) failed - `script` フェーズのコマンドが 0 以外の終了コードを返した。ジョブは完了するまで実行を続けます。
(9) canceled - ユーザーがジョブの完了前にキャンセルした。
(10) ビルドが壊れている原因のトラブルシューティングを始めるには、Common Builds Problems のページが役立ちます。

---- 用語集 ----
  - in sequence（段落 2）：順番に、順次
  - in parallel（段落 3）：並列に、同時に
  - sequential（段落 3）：順次の、連続した順序の
  - composed of（段落 3）：〜で構成されている
  - clones（段落 4）：(リポジトリ)をクローンする、複製して取得する
  - repository（段落 4）：リポジトリ(ソースコードを管理する保管場所)
  - virtual environment（段落 4）：仮想環境
  - carries out（段落 4）：〜を実行する、遂行する
  - non-zero（段落 4）：ゼロ以外の
  - optional（段落 5）：任意の、必須ではない
  - errored（段落 7）：エラーになった(Travis CI のジョブ状態の一つ)
  - exit code（段落 7）：終了コード(コマンドが終了時に返す数値)
  - canceled（段落 9）：キャンセルされた
  - troubleshooting（段落 10）：トラブルシューティング、問題の原因調査と解決


========== 問題 3824：What Is Continuous Integration?（Normal・235 語）==========

Q1（main_idea）正解 A（検証モデル A）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. It explains what continuous integration is and how Travis CI supports it.
     継続的インテグレーションとは何か、そして Travis CI がそれをどう支援するかを説明している。
  B. It describes how to migrate large projects to GitHub repositories.
     大規模なプロジェクトを GitHub リポジトリへ移行する方法を説明している。
  C. It teaches how to write configuration files for Travis CI builds.
     Travis CI のビルド用設定ファイルの書き方を教えている。
  D. It compares Travis CI with other continuous integration platforms.
     Travis CI を他の継続的インテグレーションプラットフォームと比較している。
  根拠：段落 3「As a continuous integration platform, Travis CI supports your development process by automatically building and testing code changes, providing immediate feedback on the success of the change.」
  解説：本文は CI の定義(段落 2)を示し、Travis CI が自動ビルド・テストで開発を支援すること(段落 3〜5)を説明しています。他社ツールとの比較、設定ファイルの書き方、GitHub への移行方法は本文で扱われていません。

Q2（detail）正解 A（検証モデル A）
  設問の和訳：段落 4 によると、ビルドのタスクが1つ以上失敗した場合、どうなりますか。
  設問：According to paragraph 4, what happens when one or more tasks in a build fail?
  A. The build is regarded as broken.
     そのビルドは壊れている(失敗した)と見なされる。
  B. The build is skipped and the code is deployed anyway.
     そのビルドはスキップされ、コードはとにかくデプロイされる。
  C. The build is retried in a new virtual environment.
     そのビルドは新しい仮想環境で再試行される。
  D. The build is marked as passed with warnings.
     そのビルドは警告付きで成功と記録される。
  根拠：段落 4「If one or more of those tasks fail, the build is considered broken.」
  解説：段落 4 に、タスクが1つでも失敗するとビルドは「broken」と見なされるとあります。再試行、失敗を無視したデプロイ、警告付きの成功といった記述は本文にありません。

Q3（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 5 の「depend on」に最も近い意味はどれですか。
  設問：The phrase "depend on" in paragraph 5 is closest in meaning to ...
  A. rely on
  B. compete with
  C. copy from
  D. look after
  根拠：段落 5「This means you can have jobs depend on each other with Build Stages, set up notifications, prepare deployments after builds and many other tasks.」
  解説：「depend on each other」は、ジョブが互いに頼り合う(あるジョブが別のジョブの結果を前提にする)関係を表すので、「rely on」が最も近いです。「compete with」(競う)・「copy from」(写す)・「look after」(世話をする)は、ビルドステージでジョブの順番を決めるという文脈に合いません。

---- 本文の和訳 ----
(1) Travis CI へようこそ!このページでは、プラットフォームとドキュメント全体で使われる背景知識や用語を紹介します。ここが初めての方や、継続的インテグレーション(CI)が初めての方に役立つでしょう。
### 継続的インテグレーションとは?
(2) 継続的インテグレーションとは、開発サイクルの最後に大きな変更をまとめてマージするのではなく、小さなコード変更を頻繁にマージするプラクティスです。その目的は、より小さな単位で開発とテストを行うことで、より健全なソフトウェアを作ることです。ここで Travis CI の出番となります。
(3) 継続的インテグレーションプラットフォームとして、Travis CI はコードの変更を自動的にビルドしてテストし、その変更が成功したかどうかを即座にフィードバックすることで、開発プロセスを支援します。また Travis CI は、デプロイや通知を管理することで、開発プロセスの他の部分も自動化できます。
### CI ビルドと自動化:ビルド、テスト、デプロイ
(4) ビルドを実行すると、Travis CI は GitHub リポジトリをまっさらな仮想環境にクローンし、コードをビルドしてテストするための一連のタスクを実行します。それらのタスクが1つでも失敗すると、そのビルドは broken(壊れている)と見なされます。タスクがどれも失敗しなければ、そのビルドは成功と見なされ、Travis CI はコードを Web サーバーやアプリケーションホストにデプロイできます。
(5) CI ビルドは、デリバリーワークフローの他の部分も自動化できます。つまり、Build Stages でジョブ同士に依存関係を持たせたり、通知を設定したり、ビルド後のデプロイを準備したりと、他にも多くのタスクを行えます。

---- 用語集 ----
  - terminologies（段落 1）：用語、専門用語
  - throughout（段落 1）：〜の至るところで、〜全体にわたって
  - merging（段落 2）：(コードの変更を)マージする、統合する
  - increments（段落 2）：少しずつの増分、小さな単位
  - comes in（段落 2）：登場する、役割を果たす
  - immediate（段落 3）：即座の
  - deployments（段落 3）：デプロイ、本番環境などへの配備
  - clones（段落 4）：(リポジトリを)クローンする、複製する
  - brand-new（段落 4）：真新しい、まっさらな
  - carries out（段落 4）：(作業などを)実行する
  - broken（段落 4）：(ビルドが)失敗した状態の
  - workflow（段落 5）：ワークフロー、作業の流れ
  - depend on（段落 5）：〜に依存する
  - set up（段落 5）：設定する、セットアップする


========== 問題 3773：What Are Build Stages?（Normal・308 語）==========

Q1（main_idea）正解 B（検証モデル B）
  設問の和訳：この文章の主旨は何ですか。
  設問：What is the main idea of this passage?
  A. It lets you schedule jobs to start at fixed times of day regardless of whether other jobs have finished.
     他のジョブが終了したかどうかに関係なく、1日の決まった時刻にジョブを開始するようスケジュールできる。
  B. It lets you group jobs into stages, where jobs within a stage run together and stages run in order.
     ジョブをステージにグループ化でき、ステージ内のジョブは同時に実行され、ステージ同士は順番に実行される。
  C. It lets you split one job into smaller tasks that are executed in a random order on separate servers.
     1つのジョブを小さなタスクに分割し、別々のサーバー上でランダムな順序で実行できる。
  D. It lets you run every job in a build one at a time so that resource usage stays as low as possible.
     リソース使用量を最小限に抑えるため、ビルド内のすべてのジョブを1つずつ実行できる。
  根拠：段落 6「Stages group jobs that run in parallel and different stages run sequentially.」
  解説：この文章は、ジョブをステージにまとめ、ステージ内は並列、ステージ間は順次実行するという仕組みを説明しています。ジョブの分割やランダム実行、時刻指定のスケジュール、すべてを1つずつ実行するといった内容は述べられていません。

Q2（detail）正解 A（検証モデル A）
  設問の和訳：段落 7 によると、ステージ内の1つのジョブが失敗した場合に何が起こりますか。
  設問：According to paragraph 7, what happens when one job in a stage fails?
  A. The other jobs in that stage still finish, but later stages are canceled and the build is marked as failed.
     同じステージの他のジョブは最後まで実行されるが、後続のステージはキャンセルされ、ビルドは失敗となる。
  B. The other jobs in that stage still finish, and the later stages run as planned before the build is reported failed.
     同じステージの他のジョブは最後まで実行され、後続のステージも予定どおり実行されたうえでビルドが失敗として報告される。
  C. The failed job is retried automatically, and the later stages start once the retry has finished running.
     失敗したジョブは自動的に再試行され、再試行が終わると後続のステージが始まる。
  D. The other jobs in that stage are stopped immediately, and the following stages are run to collect more results.
     同じステージの他のジョブは直ちに停止され、より多くの結果を集めるために後続のステージが実行される。
  根拠：段落 7「If one job fails in one stage, all other jobs on the same stage will still complete, but all jobs in the subsequent stages will be canceled and the build fails.」
  解説：段落 7 によると、あるジョブが失敗しても同じステージの他のジョブは完了しますが、後続ステージのジョブはキャンセルされ、ビルドは失敗します。他のジョブが即座に止まる、自動再試行される、後続ステージが実行される、という内容は本文にありません。

Q3（purpose）正解 B（検証モデル B）
  設問の和訳：著者は段落 3 でRubyのgemやnpmパッケージの例をなぜ挙げていますか。
  設問：Why does the author give the example of a Ruby gem or an npm package in paragraph 3?
  A. to explain why jobs in one stage must run one at a time instead of in parallel
     1つのステージ内のジョブが並列ではなく1つずつ実行されなければならない理由を説明するため
  B. to illustrate a typical use of stages: releasing only after parallel tests all pass
     ステージの典型的な使い方(並列のテストがすべて通った後にだけリリースする)を示すため
  C. to argue that testing against several runtime versions is unnecessary for most libraries
     ほとんどのライブラリでは複数のランタイムバージョンに対するテストは不要だと主張するため
  D. to show that build stages can only be used for packages written in Ruby or Node.js
     ビルドステージがRubyまたはNode.jsで書かれたパッケージにしか使えないことを示すため
  根拠：段落 3「And you want to release your gem or package only if all tests have passed and completed successfully.」
  解説：段落 3 の例は、段落 2 で述べた最も一般的な使い方(複数の並列ジョブが成功した後にだけ、あるジョブを実行する)を、ライブラリを複数のバージョンで並列にテストしてからリリースする場面で示しています。ステージの中のジョブは並列に動く(段落 1)ので、1 つずつ実行されなければならないという選択肢は逆です。テストは不要だという主張や、Ruby・Node.js に限るという話は本文にありません。

Q4（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 4 の「elaborated」に最も近い意味はどれですか。
  設問：The word "elaborated" in paragraph 4 is closest in meaning to ...
  A. rarely used in practice
  B. poorly documented
  C. complicated and detailed
  D. inexpensive to operate
  根拠：段落 4「Of course, there are a lot more and a lot more elaborated use cases than this one.」
  解説：「elaborated use cases」は、先の単純な例より手の込んだ、複雑で詳細なユースケースを指し、「complicated and detailed」が最も近いです。「than this one」と比較されているため、より複雑という意味になります。「rarely used in practice」(実際にはほとんど使われない)・「poorly documented」(説明が足りない)・「inexpensive to operate」(動かすのが安い)は、複雑さを比べる文脈に合いません。

---- 本文の和訳 ----
### ビルドステージとは?
(1) ビルドステージは、ジョブをグループ化し、各ステージ内のジョブは並列に実行し、ステージ同士は順番に1つずつ実行する仕組みです。
(2) 最もシンプルで一般的な使い方では、他の複数の並列ジョブがすべて正常に完了した場合にだけ、あるジョブを実行させることができます。
(3) たとえば、Rubyのgemやnpmパッケージのようなライブラリを、さまざまなランタイム(RubyやNode.js)のバージョンに対して並列にテストしたいとします。そして、すべてのテストが成功して完了した場合にのみ、gemやパッケージをリリースしたいとします。ビルドステージを使えば、これが可能になります。
(4) もちろん、これよりもはるかに多くの、そしてはるかに手の込んだユースケースがあります。たとえば、最初のステージの単一のジョブで依存関係のキャッシュを温めておき、2番目のステージの複数のジョブでそのキャッシュを使うこともできます。あるいは、まずDockerイメージを生成してプッシュし、その後それを複数のジョブで並列にテストすることもできます。また、ユニットテストを実行し、ステージング環境にデプロイし、スモークテストを実行し、その後はじめて本番環境にデプロイすることもできます。
### ビルドステージはどのように動作するのか?
(5) ビルドステージの考え方は、強力で柔軟でありながら、シンプルで取っつきやすいものです。
(6) ステージは並列に実行されるジョブをグループ化し、異なるステージ同士は順番に実行されます。
(7) ステージとは、並列に実行できるジョブのグループです。ただし、各ステージは1つずつ順番に実行され、前のステージのすべてのジョブが正常に完了した場合にのみ先へ進みます。あるステージで1つのジョブが失敗しても、同じステージの他のジョブは最後まで完了しますが、後続のステージのジョブはすべてキャンセルされ、ビルドは失敗します。
(8) ステージごとに必要な数だけジョブを設定でき、デリバリープロセスが必要とする数だけステージを持つこともできます。

---- 用語集 ----
  - in parallel（段落 1）：並列に、同時に
  - sequentially（段落 1）：順番に、逐次的に
  - use case（段落 2）：ユースケース、利用場面
  - against（段落 3）：〜に対して(テストする)
  - runtime（段落 3）：ランタイム、実行環境
  - release（段落 3）：リリースする、公開する
  - elaborated（段落 4）：手の込んだ、複雑な
  - warm up（段落 4）：事前に準備しておく(キャッシュを温める)
  - dependency caches（段落 4）：依存関係のキャッシュ
  - smoke tests（段落 4）：スモークテスト(基本動作の簡易確認テスト)
  - approachable（段落 5）：取っつきやすい、分かりやすい
  - proceed（段落 7）：先に進む
  - subsequent（段落 7）：後続の、その後の
  - canceled（段落 7）：キャンセルされる、中止される
  - delivery process（段落 8）：デリバリープロセス(ソフトウェアを届ける一連の工程)


========== 問題 4005：How Pull Requests are Built（Normal・230 語）==========

Q1（detail）正解 B（検証モデル B）
  設問の和訳：段落 7 によると、Travis CI はプルリクエストに対して何をビルドしますか。
  設問：According to paragraph 7, what does Travis CI build for a pull request?
  A. Travis CI builds both the pushed commits and the merge with the upstream branch.
     Travis CI は、プッシュされたコミットと、アップストリームブランチとのマージ結果の両方をビルドする。
  B. Travis CI builds the merge of the source and upstream branches, not the pushed commits.
     Travis CI は、プッシュされたコミットではなく、ソースブランチとアップストリームブランチのマージ結果をビルドする。
  C. Travis CI builds the upstream branch alone after the pull request has been opened on GitHub.
     Travis CI は、プルリクエストが GitHub で作成された後、アップストリームブランチだけをビルドする。
  D. Travis CI builds only the commits that were pushed to the source branch of the pull request.
     Travis CI は、プルリクエストのソースブランチにプッシュされたコミットだけをビルドする。
  根拠：段落 7「Rather than build the commits that have been pushed to the branch the pull request is from, we build the merge between the source branch and the upstream branch.」
  解説：段落 7 に、プルリクエスト元のブランチにプッシュされたコミットをビルドするのではなく、ソースブランチとアップストリームブランチのマージ結果をビルドするとあります。コミットとマージ結果の両方をビルドするという選択肢と、プッシュされたコミットだけをビルドするという選択肢は、本文の「rather than」(〜ではなく)と合いません。アップストリームブランチだけをビルドするという選択肢は本文に書かれていません。

Q2（main_idea）正解 D（検証モデル D）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. The process of creating a new repository and configuring its build settings
     新しいリポジトリを作成し、そのビルド設定を行うプロセス
  B. The steps for merging a pull request into the upstream branch on GitHub
     GitHub でプルリクエストをアップストリームブランチにマージする手順
  C. The differences between draft pull requests and regular pull requests
     ドラフトのプルリクエストと通常のプルリクエストの違い
  D. The way Travis CI builds pull requests and how to control it
     Travis CI がプルリクエストをどのようにビルドするかと、それを制御する方法
  根拠：段落 3「When a pull request is opened on GitHub, Travis CI receives a notification and runs a build.」
  解説：この文章は、プルリクエストが開かれたときの Travis CI のビルドの流れ、ステータスの表示、ビルド対象の決め方、そしてビルドを無効にしたりブランチを限定したりする設定を説明しています。マージ手順やドラフトの違い、リポジトリ作成は中心的な話題ではありません。

Q3（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 9 の「trigger」に最も近い意味はどれですか。
  設問：The word "trigger" in paragraph 9 is closest in meaning to ...
  A. start
  B. finish
  C. report
  D. limit
  根拠：段落 9「To only build pull requests targeting specific branches you can use the `branches: only:` key, which will also restrict the branches that trigger builds.」
  解説：「trigger builds」は、ビルドを開始させるという意味です。ここでは、どのブランチがビルドを開始させるかを制限するという文脈なので「start」が最も近いです。「limit」(制限する)は同じ文の「restrict」の意味で、trigger の意味ではありません。「finish」(終える)や「report」(報告する)は文脈に合いません。

---- 本文の和訳 ----
(1) プルリクエストのビルドは Travis CI に欠かせない機能です。GitHub でプルリクエストが作成されるたびに、Travis CI はそれをビルドし、プルリクエストのページのステータスアイコンを更新します。
(2) プルリクエストが作成者によってドラフトとみなされている間にビルドされたかどうかは、Web UI の `DRAFT` タグを見ると確認できます。GitHub でドラフトのプルリクエストのイベントがどのように動作するかも確認してください。
### プルリクエストのビルド方法
(3) GitHub でプルリクエストが作成されると、Travis CI は通知を受け取ってビルドを実行します。ビルド中、プルリクエストのステータスアイコンは次のいずれかのステータスに更新されます。
(4) ビルドがまだ実行中であることを示す警告。
(5) ビルドが失敗したという通知。このプルリクエストはマージすべきではありません。
(6) ビルドが成功したという通知。このプルリクエストはマージできます。
(7) Travis CI は、プルリクエストが最初に作成されたときと、プルリクエストにコミットが追加されるたびにビルドします。プルリクエストの元のブランチにプッシュされたコミットをビルドするのではなく、ソースブランチとアップストリームブランチをマージした結果をビルドします。
(8) プルリクエストではなく push イベントのみでビルドするには、リポジトリの設定で Build on Pull Requests を無効にします。
(9) 特定のブランチを対象とするプルリクエストだけをビルドするには、`branches: only:` キーを使用できます。これはビルドを開始させるブランチも制限します。

---- 用語集 ----
  - essential（段落 1）：不可欠な、欠かせない
  - identify（段落 2）：見分ける、特定する
  - draft（段落 2）：下書きの、ドラフト状態の
  - contributor（段落 2）：貢献者、プルリクエストの作成者
  - Check（段落 2）：確認する、調べる
  - receives（段落 3）：受け取る
  - notification（段落 3）：通知
  - merged（段落 5）：マージされる、統合される
  - commits（段落 7）：コミット(変更の記録単位)
  - Rather than（段落 7）：〜ではなくて、〜する代わりに
  - source branch（段落 7）：ソースブランチ、変更元のブランチ
  - upstream branch（段落 7）：アップストリームブランチ、マージ先の元となるブランチ
  - disable（段落 8）：無効にする
  - targeting（段落 9）：(マージ先として)対象にする
  - restrict（段落 9）：制限する
  - trigger（段落 9）：(処理を)引き起こす、開始させる


========== 問題 3741：Leaking secrets to build logs（Normal・320 語）==========

Q1（main_idea）正解 A（検証モデル A）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. It explains how secret values can accidentally appear in build logs and how to reduce that risk.
     シークレットの値がビルドログに誤って現れる仕組みと、そのリスクを減らす方法を説明している。
  B. It teaches how to write bash scripts that print detailed debugging output safely.
     詳細なデバッグ出力を安全に表示する bash スクリプトの書き方を教えている。
  C. It describes how to install Travis CI and configure its command line interface tool.
     Travis CI のインストール方法と、そのコマンドラインインターフェースツールの設定方法を説明している。
  D. It compares several CI services according to how securely they store environment variables.
     環境変数をどれだけ安全に保存するかという観点で、複数の CI サービスを比較している。
  根拠：段落 1「Despite our best efforts, there are, however, many ways in which secure information can accidentally be exposed.」
  解説：この節は、秘密情報がビルドログに誤って漏れる様々な原因を挙げ、出力のリダイレクトや暗号化シークレットの利用といった対策を紹介しています。Travis CI のインストール方法の説明や複数 CI サービスの比較はなく、デバッグ出力を安全に表示する方法を教えているわけでもありません。

Q2（detail）正解 B（検証モデル B）
  設問の和訳：この文章によると、秘密情報を使う特定のコマンドに対して何ができますか。
  設問：According to the passage, what can you do with a particular command that uses secure information?
  A. Move the command into a plugin that hides its arguments while it operates.
     そのコマンドを、動作中に引数を隠すプラグインに移す。
  B. Send the output of that command to `/dev/null`, so nothing is shown in the logs.
     そのコマンドの出力を `/dev/null` に送り、ログに何も表示されないようにする。
  C. Wrap the command in `set -x` so that every step is recorded for later review.
     コマンドを `set -x` で囲み、後で確認できるようにすべての手順を記録する。
  D. Run the command through `printenv` to check which variables are exposed.
     そのコマンドを `printenv` 経由で実行し、どの変数が露出しているかを確認する。
  根拠：段落 10「you can redirect its output to `/dev/null` to make sure it does not accidentally publish anything」
  解説：段落 10 によると、秘密情報を使う特定のコマンドは、出力を `/dev/null` にリダイレクトすれば何も誤って公開されません。`set -x` や `printenv` は、むしろ情報を露出させる原因として挙げられています。プラグインで引数を隠す方法は述べられていません。

Q3（vocabulary）正解 B（検証モデル B）
  設問の和訳：段落 1 の「look out for」に最も近い意味はどれですか。
  設問：The phrase "look out for" in paragraph 1 is closest in meaning to ...
  A. to search for and collect
  B. to watch carefully for
  C. to describe in more detail
  D. to keep for a long time
  根拠：段落 1「Some things to look out for are:」
  解説：「look out for」は「〜に気をつける、〜がないか注意して見張る」という意味で、段落 1 では、秘密情報が漏れる原因になりうるものに注意するよう促しています。「to watch carefully for」が最も近いです。「to search for and collect」(探して集める)・「to describe in more detail」(詳しく説明する)・「to keep for a long time」(長く保つ)は、注意を促す文脈に合いません。

Q4（inference）正解 C（検証モデル C）
  設問の和訳：段落 14 から、暗号化されたシークレットの利用について何が推測できますか。
  設問：What can be inferred from paragraph 14 about using encrypted secrets?
  A. Debug output is harmless as long as the secret is defined in the Repository Settings.
     シークレットが Repository Settings で定義されていれば、デバッグ出力は無害だ。
  B. Encrypted secrets can never be printed, so log scanning is only needed for unencrypted files.
     暗号化されたシークレットは決して出力されないので、ログスキャンが必要なのは暗号化されていないファイルだけだ。
  C. Encryption alone cannot fully prevent exposure, because the secret must be decrypted while the job runs.
     暗号化だけでは漏洩を完全には防げない。ジョブの実行中にはシークレットを復号しなければならないからだ。
  D. Decrypting a file early in the job is safer because the secret is then hidden for longer.
     ファイルをジョブの早い段階で復号するほうが、シークレットが長く隠されるので安全だ。
  根拠：段落 14「Thus debug outputs to the standard outputs may still result in secret exposure.」
  解説：段落 14 は、シークレットを使うにはビルドジョブ環境で復号する必要があり、そのためデバッグ出力で漏洩しうると述べています。したがって暗号化だけでは不十分だと推測できます。暗号化しても出力されないとは言えず、復号は必要最短時間にとどめるよう段落 13 で勧められています。Repository Settings で定義しても安全とは述べられていません。

---- 本文の和訳 ----
### ビルドログへのシークレットの漏洩
(1) 私たちが最善を尽くしているにもかかわらず、セキュアな情報が誤って露出してしまう方法は数多くあります。これらは、使用しているツールや有効にしている設定によって異なります。注意すべき点には次のようなものがあります。
(2) bash スクリプト内の `set -x` や `set -v` など、コマンドを標準出力に複製して表示する設定。
(3) `env` や `printenv` を実行して環境変数を表示すること。
(4) コード内でシークレットを出力すること。たとえば `echo "$SECRET_KEY"` などです。
(5) `php -i` など、エラー出力にシークレットを出力するツールを使うこと。
(6) `git fetch` や `git push` のような git コマンドが、トークンやその他のセキュアな環境変数を露出させる場合があります。
(7) 文字列のエスケープ処理のミス。
(8) コマンドの出力の詳細度を上げる設定。
(9) 動作中にシークレットを露出させる可能性のあるテストツールやプラグイン。
(10) コマンドに何も出力させないようにすることは、セキュアな情報を誤って表示してしまうのを避ける一つの方法です。セキュアな情報を使っている特定のコマンドがある場合は、次の例のように、その出力を `/dev/null` にリダイレクトして、誤って何も公開されないようにすることができます。
(11) Travis CI を使用している間は、ビルドジョブのログでシークレットが露出するリスクを減らすための追加の手段を検討するとよいでしょう。
### 暗号化されたシークレットを使う
(12) Travis CI では、Travis-CLI(コマンドラインインターフェースツール)でシークレットを暗号化するか、Travis CI の Repository Settings でシークレットを定義することができます。
(13) シークレットがソースコードリポジトリ内の暗号化ファイルに保存される場合は、代わりにシークレット入りのファイルを暗号化し、ビルドジョブ中にそれを使うこともできます。ファイルの復号は必要な最短時間にとどめ、一時的な環境変数は不要になり次第ビルドジョブ環境から削除してください。
(14) シークレットを使うためには、ある時点でビルドジョブ環境に対して復号しなければならないことに留意してください。そのため、標準出力へのデバッグ出力によって、依然としてシークレットが露出する可能性があります。ジョブ後の追加のログスキャン処理は、こうした漏洩をできるだけ多く見つけることを目的としています。

---- 用語集 ----
  - Despite（段落 1）：〜にもかかわらず
  - accidentally（段落 1）：誤って、うっかり
  - exposed（段落 1）：(秘密情報などが)露出する、漏洩する
  - look out for（段落 1）：〜に注意する、〜を警戒する
  - duplicate（段落 2）：〜を複製する、二重に出力する
  - escaping（段落 7）：エスケープ処理(特殊文字を無効化する処理)
  - verbosity（段落 8）：出力の詳細さ(冗長さ)
  - redirect（段落 10）：(出力を)リダイレクトする、別の宛先に向ける
  - means（段落 11）：手段、方法
  - encrypt（段落 12）：〜を暗号化する
  - Shall the secret be stored（段落 13）：もしシークレットが保存される場合は
  - Decrypt（段落 13）：〜を復号する
  - mind（段落 14）：〜に留意する、気をつける
  - result in（段落 14）：(結果として)〜を招く、〜になる
  - scanning（段落 14）：スキャン、走査(内容を調べること)


========== 問題 3784：Broken Tests that previously worked（Normal・266 語）==========

Q1（detail）正解 A（検証モデル A）
  設問の和訳：本文によると、大きなコード変更がないのにテストが突然失敗する一般的な原因は何ですか。
  設問：According to the passage, what is a very common cause of a test suddenly breaking without major code changes?
  A. A change in an upstream dependency that the project relies on
     プロジェクトが利用する上流の依存関係の変更
  B. A shortage of memory in the build sandbox for all tests
     すべてのテストにおけるビルドサンドボックスのメモリ不足
  C. A failure of the build log to list the package versions
     ビルドログがパッケージのバージョンを一覧表示できないこと
  D. A major rewrite of the test code by the project team
     プロジェクトチームによるテストコードの大規模な書き換え
  根拠：段落 1「A very common cause when a test is suddenly breaking without any major code changes involved is a change in upstream dependencies.」
  解説：段落 1 では、大きなコード変更がないのにテストが突然失敗する一般的な原因は上流の依存関係の変更だと述べています。コードの大規模な書き換えは「大きな変更がない」という前提に反します。メモリ不足は別の節の話題で、ビルドログは確認手段であって原因ではありません。

Q2（inference）正解 A（検証モデル A）
  設問の和訳：以前成功していたビルドを再実行して失敗した場合、何が推測できますか。
  設問：What can be inferred if a previously green build fails when it is restarted?
  A. It will probably fail too, suggesting an updated dependency is the cause.
     おそらく同様に失敗し、更新された依存関係が原因だと示唆される。
  B. It will probably fail too, suggesting the build sandbox has too little memory.
     おそらく同様に失敗し、ビルドサンドボックスのメモリが少なすぎることが示唆される。
  C. It will probably pass again, suggesting the build log is missing versions.
     おそらく再び成功し、ビルドログにバージョンが欠けていることが示唆される。
  D. It will probably pass again, proving the test code itself is broken.
     おそらく再び成功し、テストコード自体が壊れていることが証明される。
  根拠：段落 4「If that build suddenly fails too, there's a good chance, that a dependency was updated and is causing the breakage.」
  解説：段落 4 によると、以前成功していたビルドを再実行して同様に失敗すれば、依存関係が更新されて問題を起こしている可能性が高いと分かります。成功するという選択肢は本文の内容と逆です。メモリ不足は別の話題で、この確認方法とは関係ありません。

Q3（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 10 の「exhausting」に最も近い意味はどれですか。
  設問：The word "exhausting" in paragraph 10 is closest in meaning to ...
  A. running out of
  B. setting aside
  C. keeping track of
  D. making use of
  根拠：段落 10「This is usually caused by the script or one of the programs it runs exhausting the memory available in the build sandbox, which is currently 3GB.」
  解説：exhausting the memory は利用可能なメモリを使い果たすことで、「running out of」が最も近い意味です。他の選択肢は「活用する」「把握する」「取っておく」という意味で、メモリ不足で Killed になる文脈に合いません。

---- 本文の和訳 ----
### 以前は動いていたテストが壊れる場合
(1) 大きなコード変更がないのにテストが突然失敗する場合、非常によくある原因は上流の依存関係の変更です。
(2) これは Ubuntu のパッケージの場合もあれば、RubyGems、NPM パッケージ、Pip、Composer など、プロジェクトで使う言語の依存関係のいずれかの場合もあります。
(3) これが原因かどうかを確認するには、次のようにします。
(4) 成功していたビルド(たとえば、最後に動作が確認できたビルド)を再実行します。そのビルドも突然失敗する場合は、依存関係が更新されて破損を引き起こしている可能性が高いです。
(5) ビルドログにある依存関係の一覧(通常はバージョン付きで出力されます)を確認し、変更されたものがないか調べます。
(6) 場合によっては、更新された間接的な依存関係が原因のこともあります。
(7) どの依存関係が更新されたかを突き止めたら、それを最後に動作が確認できたバージョンに固定します。
(8) さらに、当社ではビルド環境を定期的に更新しており、それによって言語や実行中のサービスの新しいバージョンが取り込まれます。
### ビルドスクリプトがエラーなしで強制終了される場合
(9) ビルドスクリプトがエラーを起こし、ログのメッセージが `Killed` のようになることがあります。
(10) これは通常、スクリプトまたはスクリプトが実行するプログラムのいずれかが、ビルドサンドボックスで利用可能なメモリ(現在は 3GB)を使い果たすことが原因です。加えて、2 コアが利用可能で、バースト可能です。
(11) 使用しているツールによっては、次のようないくつかの原因が考えられます。
(12) Ruby のテストスイートがメモリを消費しすぎる。
(13) 並列に実行するテストが、多すぎるプロセスやスレッドを使う(例: `parallel_test` gem を使う場合)。
(14) g++ がファイルのコンパイルに多くのメモリを必要とする(たとえば、多数のテンプレートが含まれている場合)。

---- 用語集 ----
  - breaking（段落 1）：壊れる、失敗する
  - upstream dependencies（段落 1）：上流の依存関係(自分のプロジェクトが利用する外部のパッケージやライブラリ)
  - find out（段落 3）：突き止める、確かめる
  - used to be（段落 4）：以前は〜だった
  - green（段落 4）：(CIで)成功している状態の
  - breakage（段落 4）：破損、動かなくなること
  - indirect dependency（段落 6）：間接的な依存関係(依存先がさらに依存しているもの)
  - figuring out（段落 7）：突き止める、理解する
  - lock（段落 7）：(バージョンを)固定する
  - brings in（段落 8）：取り込む、導入する
  - exhausting（段落 10）：使い果たす
  - sandbox（段落 10）：サンドボックス(隔離された実行環境)
  - bursted（段落 10）：一時的に上限を超えて使える(バースト可能な)
  - in parallel（段落 13）：並列で、同時に
  - templates（段落 14）：テンプレート(C++の型に依存しない汎用コードの仕組み)


========== 問題 2301：Dependencies with `yield` and `except`, Technical Details（Hard・311 語）==========

Q1（main_idea）正解 D（検証モデル D）
  設問の和訳：この文章の主題は何ですか。
  設問：What is the main topic of this passage?
  A. Why FastAPI removed exception handlers and background tasks from dependencies that use `yield`
     FastAPI が `yield` を使う依存関係から例外ハンドラーとバックグラウンドタスクを削除した理由
  B. How to speed up database sessions by sharing them across background tasks and exception handlers
     バックグラウンドタスクと例外ハンドラーの間でデータベースセッションを共有して高速化する方法
  C. How to install FastAPI 0.110.0 and move existing dependencies to a new background task syntax
     FastAPI 0.110.0 のインストール方法と、既存の依存関係を新しいバックグラウンドタスクの構文へ移行する方法
  D. Behavior changes in FastAPI dependencies with `yield`, and how to adjust background tasks to them
     `yield` を使う FastAPI の依存関係における挙動の変更と、それに合わせてバックグラウンドタスクを調整する方法
  根拠：段落 8「If you used to rely on this behavior, now you should create the resources for background tasks inside the background task itself」
  解説：この文章は、`yield` を使う依存関係について FastAPI 0.110.0 と 0.106.0 で変わった挙動を説明し、バックグラウンドタスク側でリソースを作り直すという対応方法を示しています。インストールや新しい構文への移行は述べられていません。また、例外ハンドラーやバックグラウンドタスクが削除されたわけではありません。セッションを共有して高速化するのでなく、むしろ共有をやめて新しく作るよう勧めています。

Q2（detail）正解 D（検証モデル D）
  設問の和訳：段落 2 によると、バージョン 0.110.0 で挙動が変更されたのはなぜですか。
  設問：According to paragraph 2, why was the behavior changed in version 0.110.0?
  A. To let dependencies with `yield` run their exit code after the response reaches the client
     `yield` を使う依存関係が、レスポンスがクライアントに届いた後に終了処理を実行できるようにするため
  B. To reduce network delay by releasing database resources before the response has been sent
     レスポンスを送る前にデータベースリソースを解放して、ネットワーク遅延を減らすため
  C. To make the internal server error handler catch every exception raised inside background tasks
     バックグラウンドタスク内で発生するすべての例外を内部サーバーエラーハンドラーが捕捉するようにするため
  D. To stop memory being consumed by unhandled forwarded errors and to match ordinary Python behavior
     処理されないまま転送されるエラーによるメモリ消費を防ぎ、通常の Python の挙動に合わせるため
  根拠：段落 2「This was changed in version 0.110.0 to fix unhandled memory consumption from forwarded exceptions without a handler (internal server errors)」
  解説：段落 2 によると、0.110.0 での変更は、ハンドラーのない転送された例外によるメモリ消費を直し、通常の Python コードの挙動と一貫させるためです。終了コードをレスポンス送信後に実行するのは 0.106.0 より前の仕様です。リソースを保持しないようにする意図は 0.106.0 の変更の理由で、0.110.0 の理由ではありません。バックグラウンドタスクの例外を捕捉する話も書かれていません。

Q3（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 8 の「rely on」に最も近い意味はどれですか。
  設問：The phrase "rely on" in paragraph 8 is closest in meaning to ...
  A. make fun of
  B. object to
  C. depend on
  D. look for
  根拠：段落 8「If you used to rely on this behavior」
  解説：「rely on」は「〜に頼る、当てにする」という意味で、「depend on」が最も近い表現です。この文では、以前の挙動を前提にしてコードを書いていた人を指しています。「make fun of」(からかう)・「object to」(反対する)・「look for」(探す)は、以前の挙動を前提にしていたという文脈に合いません。

Q4（detail）正解 A（検証モデル A）
  設問の和訳：段落 9 によると、データベースのオブジェクトの代わりに、バックグラウンドタスク関数へ何を渡すべきですか。
  設問：According to paragraph 9, what should you pass to a background task function instead of a database object?
  A. The ID of the object, so the task can fetch it again with its own session
     オブジェクトの ID。タスクが自分のセッションでそのオブジェクトをもう一度取得できるようにするため
  B. A copy of the object, so the task can avoid querying the database again
     オブジェクトのコピー。タスクがデータベースへの再問い合わせを避けられるようにするため
  C. The database session itself, so the task can reuse the connection held by the dependency
     データベースセッションそのもの。タスクが依存関係の保持する接続を再利用できるようにするため
  D. The dependency with `yield`, so the task can close its resources afterward
     `yield` を使う依存関係。タスクが後でそのリソースを閉じられるようにするため
  根拠：段落 9「you would pass the ID of that object and then obtain the object again inside the background task function」
  解説：段落 9 では、データベースのオブジェクトそのものではなくその ID をバックグラウンドタスク関数に渡し、タスク内で新しいセッションを使ってオブジェクトを取得し直すと説明しています。セッションの再利用やオブジェクトのコピーを渡す方法は、依存関係のリソースに依存するため推奨されていません。依存関係自体を渡してリソースを閉じる話も書かれていません。

---- 本文の和訳 ----
### `yield` と `except` を使う依存関係:技術的な詳細
(1) FastAPI 0.110.0 より前は、`yield` を使う依存関係の中で `except` によって例外を捕捉し、その例外を再度 raise しなかった場合、その例外は自動的に例外ハンドラーまたは内部サーバーエラーハンドラーへ raise/転送されていました。
(2) この挙動はバージョン 0.110.0 で変更されました。ハンドラーのない転送された例外(内部サーバーエラー)によって未処理のままメモリが消費される問題を修正し、通常の Python コードの挙動と一貫させるためです。
### バックグラウンドタスクと `yield` を使う依存関係:技術的な詳細
(3) FastAPI 0.106.0 より前は、`yield` の後で例外を raise することはできませんでした。`yield` を使う依存関係の終了コードはレスポンスが送信された後に実行されるため、例外ハンドラーはすでに実行済みだったからです。
(4) このように設計されていたのは、主に、依存関係が「yield」したのと同じオブジェクトをバックグラウンドタスクの中で使えるようにするためでした。終了コードはバックグラウンドタスクが終わった後に実行されるからです。
(5) これは FastAPI 0.106.0 で変更されました。レスポンスがネットワークを通って届くのを待つ間、リソースを保持し続けないようにする意図があります。
(6) さらに、バックグラウンドタスクは通常、独立したロジックのまとまりであり、独自のリソース(例:独自のデータベース接続)を持って別個に扱われるべきものです。
(7) そのため、この方法ならおそらくコードがより整理されたものになるでしょう。
(8) 以前この挙動に頼っていた場合は、今後はバックグラウンドタスクのリソースをそのバックグラウンドタスクの内部で作成し、`yield` を使う依存関係のリソースに依存しないデータだけを内部で使うようにしてください。
(9) たとえば、同じデータベースセッションを使う代わりに、バックグラウンドタスクの内部で新しいデータベースセッションを作成し、その新しいセッションを使ってデータベースからオブジェクトを取得します。さらに、データベースのオブジェクトをパラメーターとしてバックグラウンドタスク関数に渡す代わりに、そのオブジェクトの ID を渡し、バックグラウンドタスク関数の内部でもう一度オブジェクトを取得します。

---- 用語集 ----
  - captured（段落 1）：(例外を)捕捉する、キャッチする
  - unhandled（段落 2）：処理されていない、ハンドルされていない
  - memory consumption（段落 2）：メモリ消費(量)
  - forwarded（段落 2）：転送された、次へ渡された
  - consistent with（段落 2）：~と一貫した、~と矛盾しない
  - exit code（段落 3）：終了時に実行されるコード(`yield` より後の処理)
  - yielded（段落 4）：(`yield` によって)渡された、生成された
  - intention（段落 5）：意図、狙い
  - waiting for（段落 5）：~を待つ
  - independent（段落 6）：独立した
  - separately（段落 6）：別々に、個別に
  - cleaner（段落 7）：より整理された、すっきりした
  - used to（段落 8）：以前は~していた
  - rely on（段落 8）：~に頼る、~を当てにする
  - internally（段落 8）：内部的に
  - depend on（段落 8）：~に依存する
  - instead of（段落 9）：~の代わりに
  - obtain（段落 9）：取得する、得る


========== 問題 2381：Bigger Errors - Crashes（Hard・207 語）==========

Q1（main_idea）正解 A（検証モデル A）
  設問の和訳：深刻なクラッシュへの対処について、この文章の主旨は何ですか。
  設問：What is the main point of the passage about handling severe crashes?
  A. It is better to have a separate component that restarts a crashed process, since the crashed app cannot recover itself.
     クラッシュしたアプリ自身は回復できないため、クラッシュしたプロセスを再起動する別のコンポーネントを用意する方がよい。
  B. It is better to put restart logic inside each path operation, since those operations can catch every crash.
     各パスオペレーションはあらゆるクラッシュを捕捉できるため、再起動のロジックをその内部に置く方がよい。
  C. It is better to restart the application manually after deployment, since automatic tools cannot detect crashes reliably.
     自動ツールではクラッシュを確実に検出できないため、デプロイ後に手動でアプリを再起動する方がよい。
  D. It is better to let the process stay down after a crash, since restarting it would hide bugs from developers.
     再起動するとバグが開発者から隠れてしまうため、クラッシュ後はプロセスを停止したままにする方がよい。
  根拠：段落 6「You would probably want to have the thing in charge of restarting your application as an external component」
  解説：段落 6 では、Uvicorn と Python を含むアプリ自体がすでにクラッシュしているため、同じアプリのコードにはそれに対処できるものがなく、再起動担当は外部コンポーネントにすべきだと述べています。パスオペレーション内に再起動を置く案は、クラッシュ後には機能しないため誤りです。停止したままにする案や手動再起動の案は、本文で述べられていません。

Q2（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 3 の「a couple of times」に最も近い意味はどれですか。
  設問：The phrase "a couple of times" in paragraph 3 is closest in meaning to ...
  A. a small number of times
  B. exactly one time
  C. an unlimited number of times
  D. at fixed intervals
  根拠：段落 3「you would want an external component that is in charge of restarting the process, at least a couple of times...」
  解説：「a couple of times」は「数回、2〜3 回」という意味で、「a small number of times」が最も近いです。「exactly one time」(ちょうど 1 回)は couple の意味に合わず、「an unlimited number of times」(無制限に)は、段落 4 の「永遠に再起動し続けるのは意味がない」と食い違います。「at fixed intervals」(決まった間隔で)は回数ではなく間隔の話です。

Q3（inference）正解 D（検証モデル D）
  設問の和訳：起動するたびにすぐクラッシュするアプリケーションについて、何が推測できますか。
  設問：What can be inferred about an application that crashes immediately every time it starts?
  A. A crash that happens every time the app starts would usually be hidden by Uvicorn from the developers.
     アプリの起動のたびに起きるクラッシュは、たいてい Uvicorn によって開発者から隠される。
  B. A crash that happens every time the app starts would usually be fixed automatically by the restart tool.
     アプリの起動のたびに起きるクラッシュは、たいてい再起動ツールによって自動的に修正される。
  C. A crash that happens every time the app starts would usually be found only after months of production traffic.
     アプリの起動のたびに起きるクラッシュは、たいてい本番トラフィックが何か月も続いた後にようやく見つかる。
  D. A crash that happens every time the app starts would usually be found during development or just after deployment.
     アプリの起動のたびに起きるクラッシュは、たいてい開発中かデプロイ直後に見つかる。
  根拠：段落 4「But in those cases, you will probably notice it during development, or at least right after deployment.」
  解説：段落 4 では、アプリがすぐにクラッシュし続ける場合は、開発中かデプロイ直後に気づく可能性が高いと述べています。そのため、再起動を続けても意味がないケースは早期に発見されると推測できます。本番で何か月も後に見つかるという案、自動修正される案、Uvicorn が隠すという案は本文に根拠がありません。

---- 本文の和訳 ----
### より大きなエラー - クラッシュ
(1) とはいえ、アプリケーション全体をクラッシュさせ、Uvicorn と Python ごと落としてしまうようなコードを書いてしまうケースもあるかもしれません。
(2) それでも、ある一箇所のエラーが原因でアプリケーションが落ちたままになるのは望ましくないでしょう。少なくとも壊れていないパスオペレーションについては、動き続けてほしいはずです。
### クラッシュ後の再起動
(3) しかし、実行中のプロセスをクラッシュさせるような本当に深刻なエラーの場合には、少なくとも数回はプロセスを再起動する役割を担う外部コンポーネントが欲しくなるでしょう。
(4) ...ただし、アプリケーション全体がすぐにクラッシュし続けるような場合は、永遠に再起動し続けるのはおそらく意味がありません。しかしそのような場合は、開発中、少なくともデプロイ直後には気づくはずです。
(5) そこで、主なケースに焦点を当てましょう。つまり、将来、特定の状況でアプリケーションが完全にクラッシュする可能性があり、それでも再起動する意味があるケースです。
(6) アプリケーションの再起動を担当するものは、外部コンポーネントにしておきたいところです。なぜなら、その時点では Uvicorn と Python を含む同じアプリケーションがすでにクラッシュしており、同じアプリの同じコードの中には、それに対処できるものが何もないからです。

---- 用語集 ----
  - Nevertheless（段落 1）：それにもかかわらず、とはいえ
  - crashes（段落 1）：（プログラムなどを）クラッシュさせる、異常終了させる
  - entire（段落 1）：全体の、まるごとの
  - still（段落 2）：それでもなお、とはいえ
  - path operations（段落 2）：パスオペレーション（FastAPIでURLパスとHTTPメソッドに対応付けた処理）
  - broken（段落 2）：壊れた、正常に動かない
  - external component（段落 3）：外部コンポーネント（アプリの外にある別の部品）
  - in charge of（段落 3）：〜を担当している、〜の責任を負っている
  - a couple of times（段落 3）：数回、2、3回
  - Although（段落 4）：〜ではあるが
  - immediately（段落 4）：すぐに、即座に
  - make sense（段落 4）：道理にかなう、意味をなす
  - notice（段落 4）：気づく
  - deployment（段落 4）：デプロイ、本番環境への展開
  - focus on（段落 5）：〜に焦点を当てる、集中する
  - by that point（段落 6）：その時点ではすでに
  - do anything about（段落 6）：〜について何か対処する


========== 問題 2392：Load Balancer（Hard・317 語）==========

Q1（main_idea）正解 B（検証モデル B）
  設問の和訳：この文章の主旨は何ですか。
  設問：What is the main idea of this passage?
  A. A TLS Termination Proxy must be installed inside every container to encrypt HTTPS traffic.
     HTTPSトラフィックを暗号化するために、TLS Termination Proxyをすべてのコンテナ内にインストールしなければならない。
  B. A load balancer receives requests and spreads them across multiple copies of an app container.
     ロードバランサーはリクエストを受け取り、アプリコンテナの複数のコピーに振り分ける。
  C. Kubernetes replaces the load balancer by assigning one domain to each worker container.
     Kubernetesは、各ワーカーコンテナに1つのドメインを割り当てることでロードバランサーの代わりになる。
  D. Each container should run several processes so that all CPU cores are fully used.
     CPUコアを十分に使うために、各コンテナは複数のプロセスを実行すべきである。
  根拠：段落 5「using their internal networking mechanisms would allow the single load balancer that is listening on the main port to transmit communication (requests) to possibly multiple containers running your app.」
  解説：この文章は、メインポートで待ち受けるロードバランサーがリクエストを受け取り、アプリを動かす複数のコンテナに転送・分散する仕組みを説明しています。「各コンテナが複数プロセスを実行する」は、段落 6 の「通常は1プロセスだけ」と矛盾します。「TLS Termination Proxyを各コンテナ内に入れる」は、段落 1 で別のコンテナや別のツールとされていることと合いません。「Kubernetesがロードバランサーの代わりになる」は、Kubernetesの内部ネットワーク機構がロードバランサーから転送を行うという説明と異なります。

Q2（detail）正解 B（検証モデル B）
  設問の和訳：この文章によると、ロードバランサーの背後にあるコンテナは通常どのように構成されていますか。
  設問：According to the passage, how are the containers behind the load balancer typically set up?
  A. Each runs a different version of the app and shares memory with the others.
     それぞれがアプリの異なるバージョンを実行し、他のコンテナとメモリを共有する。
  B. Each is an identical copy of the app and usually runs a single process.
     それぞれがアプリの同一のコピーであり、通常は単一のプロセスを実行する。
  C. Each handles a separate URL prefix and keeps its own copy of the load balancer.
     それぞれが別々のURLプレフィックスを担当し、ロードバランサーの独自コピーを持つ。
  D. Each is identical but runs several processes that share one memory space.
     それぞれは同一だが、1つのメモリ空間を共有する複数のプロセスを実行する。
  根拠：段落 6「Each of these containers running your app would normally have just one process」
  解説：段落 6 によると、各コンテナは通常1つのプロセスだけを持ち、すべて同じものを実行する同一のコンテナです。異なるバージョンやメモリ共有については書かれておらず、むしろ各コンテナは自分専用のプロセスとメモリを持つとされています。複数プロセスを実行するという選択肢は「1プロセス」と矛盾します。URLプレフィックスごとの担当や独自のロードバランサーのコピーについては述べられていません。

Q3（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 7 の「in turns」に最も近い意味はどれですか。
  設問：The phrase "in turns" in paragraph 7 is closest in meaning to ...
  A. all at once, to every container together
  B. only after another container has failed
  C. one after another, in rotation
  D. according to the size of each request
  根拠：段落 7「would distribute the requests to each one of the containers with your app in turns」
  解説：「in turns」は「順番に」という意味で、リクエストが各コンテナへ交代で振り分けられることを表します。全コンテナへ同時に送るわけではなく、障害時だけでもなく、リクエストの大きさに基づくという記述もありません。

Q4（purpose）正解 B（検証モデル B）
  設問の和訳：段落 8 で筆者が「a different domain」と「a different URL path prefix」に言及しているのはなぜですか。
  設問：Why does the author mention "a different domain" and "a different URL path prefix" in paragraph 8?
  A. To explain why each container needs its own domain name and URL path.
     なぜ各コンテナが独自のドメイン名とURLパスを必要とするのかを説明するため。
  B. To show examples of how requests for other applications can be told apart.
     他のアプリケーション宛てのリクエストをどのように区別できるか、その例を示すため。
  C. To show that the URL prefix decides which CPU core runs the process.
     URLプレフィックスによって、どのCPUコアがプロセスを実行するかが決まることを示すため。
  D. To warn that a load balancer can only serve one domain at a time.
     ロードバランサーは一度に1つのドメインしか扱えないと警告するため。
  根拠：段落 8「to a different domain, or under a different URL path prefix」
  解説：段落 8 では、ロードバランサーがクラスター内の他のアプリ宛てのリクエストも扱えると述べ、その例として別のドメインや別のURLパスプレフィックスを挙げています。つまり、リクエストの宛先を見分ける方法の例です。各コンテナが独自のドメイン名を必要とするとは書かれていません。「一度に1つのドメインしか扱えない」は、複数のアプリを扱えるという内容と逆です。URLプレフィックスとCPUコアの関係は述べられていません。

---- 本文の和訳 ----
### ロードバランサー
(1) コンテナを使う場合、通常はメインポートで待ち受けるコンポーネントが存在します。HTTPSを処理するTLS Termination Proxyを兼ねる別のコンテナや、それに似たツールである可能性があります。
(2) このコンポーネントはリクエストの負荷を受け止め、それを(うまくいけば)バランスよくワーカーに分配するため、一般的にロードバランサーとも呼ばれます。
(3) HTTPSに使われるのと同じTLS Termination Proxyコンポーネントが、おそらくロードバランサーも兼ねることになります。
(4) また、コンテナを扱う場合、コンテナを起動・管理するシステム自体が、そのロードバランサー(TLS Termination Proxyを兼ねることもあります)から、アプリが入ったコンテナへネットワーク通信(例: HTTPリクエスト)を転送するための内部ツールをすでに備えているのが普通です。
### 1つのロードバランサーと複数のワーカーコンテナ
(5) Kubernetesや、それに似た分散コンテナ管理システムを使う場合、その内部ネットワーク機構によって、メインポートで待ち受ける単一のロードバランサーが、アプリを実行する複数のコンテナへ通信(リクエスト)を転送できるようになります。
(6) アプリを実行するこれらのコンテナは、通常それぞれ1つのプロセスだけを持ちます(例: FastAPIアプリケーションを実行するUvicornプロセス)。これらはすべて同一のコンテナで、同じものを実行しますが、それぞれが独自のプロセスやメモリなどを持ちます。そうすることで、CPUの異なるコア上、さらには異なるマシン上での並列化を活用できます。
(7) そして、ロードバランサーを備えた分散コンテナシステムは、アプリを実行する各コンテナにリクエストを順番に振り分けます。そのため、各リクエストは、アプリを実行する複数のレプリカコンテナのうちの1つによって処理されることになります。
(8) また通常、このロードバランサーは、クラスター内の他のアプリ宛て(例: 別のドメイン、または別のURLパスプレフィックス配下)のリクエストも処理でき、その通信をクラスター内で動いているその別のアプリケーションの適切なコンテナへ転送します。

---- 用語集 ----
  - listening on（段落 1）：(ポートで)接続を待ち受ける
  - TLS Termination Proxy（段落 1）：TLS通信を終端(復号)してバックエンドに転送するプロキシ
  - distribute（段落 2）：分配する、振り分ける
  - Load Balancer（段落 2）：ロードバランサー(リクエストの負荷を複数のサーバーに分散する仕組み)
  - transmit（段落 4）：伝送する、転送する
  - working with（段落 5）：〜を使って作業する、〜を扱う
  - distributed（段落 5）：分散された(複数のマシンにまたがる)
  - mechanisms（段落 5）：仕組み、機構
  - identical（段落 6）：まったく同じの、同一の
  - take advantage of（段落 6）：〜を活用する
  - parallelization（段落 6）：並列化
  - in turns（段落 7）：順番に、交代で
  - replicated（段落 7）：複製された、レプリカとして作られた
  - go to（段落 8）：(リクエストなどが)〜宛てに送られる
  - cluster（段落 8）：クラスター(まとめて管理されるマシン群)
  - prefix（段落 8）：接頭辞(パスの先頭部分)


========== 問題 2303：Async Tests（Normal・209 語）==========

Q1（main_idea）正解 A（検証モデル A）
  設問の和訳：この文章の主旨は何ですか。
  設問：What is the main point of this passage?
  A. Async tests use an AnyIO plugin and HTTPX directly, because `TestClient` cannot work inside them.
     非同期のテストでは、`TestClient` が中で動かないため、AnyIO のプラグインと HTTPX を直接使う。
  B. The `TestClient` should be replaced by a database library whenever tests query data asynchronously.
     テストが非同期にデータを問い合わせる場合は常に、`TestClient` をデータベースライブラリに置き換えるべきである。
  C. AnyIO makes the `TestClient` run faster by converting synchronous endpoints into asynchronous ones.
     AnyIO は同期的なエンドポイントを非同期のものに変換することで、`TestClient` を高速化する。
  D. FastAPI applications that use normal `def` functions cannot be tested with any asynchronous test tools.
     通常の `def` 関数を使う FastAPI アプリケーションは、どの非同期テストツールでもテストできない。
  根拠：段落 7「The `TestClient` is based on HTTPX, and luckily, we can use it directly to test the API.」
  解説：この文章は、非同期関数を使って FastAPI アプリをテストする方法を説明しています。テスト関数を非同期にするために AnyIO のプラグインを使い、非同期関数内では `TestClient` が使えないため HTTPX を直接使う、という流れです。通常の `def` 関数を使うアプリでも内部は `async` なので、「どの非同期ツールでもテストできない」は誤りです。データベースライブラリは非同期テストが役立つ例として挙げられているだけで、`TestClient` の代わりではありません。AnyIO が `TestClient` を高速化するという記述もありません。

Q2（detail）正解 D（検証モデル D）
  設問の和訳：この文章によると、なぜ非同期のテスト関数の中では `TestClient` を使えないのですか。
  設問：According to the passage, why can't the `TestClient` be used inside asynchronous test functions?
  A. It requires an async database library, which is not available when tests are run with pytest.
     非同期のデータベースライブラリを必要とするが、pytest でテストを実行する場合はそれを利用できない。
  B. It is based on HTTPX, which cannot run inside functions that are marked with the AnyIO plugin.
     HTTPX をベースにしているが、HTTPX は AnyIO プラグインを付けた関数の中では実行できない。
  C. It can only send requests to applications whose endpoints are defined with normal `def` functions.
     通常の `def` 関数で定義されたエンドポイントを持つアプリケーションにしかリクエストを送れない。
  D. It relies on a hidden mechanism made for synchronous test functions, which fails in async ones.
     同期的なテスト関数向けに作られた隠れた仕組みに依存しており、それが非同期のテスト関数では機能しない。
  根拠：段落 6「But that magic doesn't work anymore when we're using it inside asynchronous functions.」
  解説：段落 6 によると、`TestClient` は内部の「magic」によって、通常の `def` のテスト関数から非同期の FastAPI アプリを呼び出しています。この仕組みは非同期関数の中では働かないため、`TestClient` は使えなくなります。`def` 関数のエンドポイントにしか使えないという記述はなく、非同期データベースライブラリが必要という記述もありません。HTTPX は非同期テストで直接使うものとして紹介されており、AnyIO プラグインの関数内で動かないとは書かれていません。

Q3（vocabulary）正解 D（検証モデル D）
  設問の和訳：段落 4 の「neat」に最も近い意味はどれですか。
  設問：The word "neat" in paragraph 4 is closest in meaning to ...
  A. optional and rarely used
  B. temporary and unofficial
  C. complicated and experimental
  D. handy and well designed
  根拠：段落 4「AnyIO provides a neat plugin for this, that allows us to specify that some test functions are to be called asynchronously.」
  解説：「neat plugin」は、テスト関数を非同期で呼び出すと指定できる、便利でよくできたプラグインという肯定的な意味です。複雑で実験的、一時的で非公式、任意でほとんど使われないといった否定的・限定的な意味は、文脈に合いません。

---- 本文の和訳 ----
### 非同期テスト
(1) 提供されている `TestClient` を使って FastAPI アプリケーションをテストする方法は、すでに見てきました。これまでは、`async` 関数を使わない同期的なテストの書き方だけを見てきました。
(2) テストで非同期関数を使えると、たとえばデータベースに非同期で問い合わせるときなどに便利です。FastAPI アプリケーションにリクエストを送るテストをして、そのあと非同期のデータベースライブラリを使いながら、バックエンドが正しいデータをデータベースにきちんと書き込んだことを確認したい場面を想像してみてください。
(3) それをどうすれば実現できるか見ていきましょう。
### pytest.mark.anyio
(4) テストの中で非同期関数を呼び出したいなら、テスト関数自体が非同期でなければなりません。AnyIO はこのための便利なプラグインを提供しており、一部のテスト関数を非同期で呼び出すよう指定できます。
### HTTPX
(5) FastAPI アプリケーションが `async def` ではなく通常の `def` 関数を使っていても、内部では `async` アプリケーションです。
(6) `TestClient` は内部で一種の魔法のような仕組みを使い、標準的な pytest のもとで、通常の `def` のテスト関数から非同期の FastAPI アプリケーションを呼び出しています。しかし、その仕組みは非同期関数の中で使うともう機能しません。テストを非同期で実行すると、テスト関数の中ではもう `TestClient` を使えなくなります。
(7) `TestClient` は HTTPX をベースにしており、幸いなことに、API をテストするために HTTPX を直接使うことができます。

---- 用語集 ----
  - Up to now（段落 1）：今までのところ、これまで
  - synchronous（段落 1）：同期的な(処理の完了を待って次に進む)
  - querying（段落 2）：(データベースに)問い合わせる
  - asynchronously（段落 2）：非同期で
  - verify（段落 2）：確認する、検証する
  - look at（段落 3）：~を見る、調べる
  - neat（段落 4）：便利で出来のよい、気の利いた
  - specify（段落 4）：指定する
  - underneath（段落 5）：内部では、実際には
  - magic（段落 6）：(内部で自動的に行われる)魔法のような仕組み
  - no longer（段落 6）：もはや~ない
  - based on（段落 7）：~に基づいている
  - luckily（段落 7）：幸運にも、ありがたいことに


========== 問題 2385：Resource Utilization（Normal・340 語）==========

Q1（main_idea）正解 B（検証モデル B）
  設問の和訳：この文章の主旨は何ですか。
  設問：What is the main point of this passage?
  A. Servers should always run at 100% utilization because idle capacity only wastes money and electricity.
     遊休能力はお金と電力を無駄にするだけなので、サーバーは常に使用率100%で動かすべきである。
  B. Servers should be used efficiently, avoiding both wasted idle capacity and running at the absolute limit.
     サーバーは、使われずに無駄になる余剰能力も、限界ぎりぎりでの稼働も避けて、効率よく使うべきである。
  C. Servers should be replaced with one larger machine because monitoring many servers is too complex.
     多数のサーバーの監視は複雑すぎるので、サーバーは1台の大きなマシンに置き換えるべきである。
  D. Servers should stay mostly idle so that the system never crashes when a sudden traffic spike occurs.
     突然のトラフィック急増が起きてもシステムが決してクラッシュしないよう、サーバーはほとんど遊ばせておくべきである。
  根拠：段落 2「you will probably want to consume as much as possible without crashing.」
  解説：この文章は、リソースを少ししか使わないと無駄になり、使いすぎるとクラッシュや遅延を招くと述べ、そのバランスを取ることを説いています。常に100%で動かすべきだという内容は、段落 5 で問題点が示されているため誤りです。ほとんど遊ばせておくという内容は、段落 3 で無駄だと述べられているため誤りです。1台の大きなマシンに置き換える話は本文にありません。

Q2（detail）正解 D（検証モデル D）
  設問の和訳：段落 5 によると、サーバーがRAMを100%使っているときにプロセスがさらにメモリを必要とすると、何が起こる可能性がありますか。
  設問：According to paragraph 5, what may happen when a server uses 100% of its RAM and a process needs more memory?
  A. It may stop only the process that asked for memory, or it may wait for RAM to free up.
     メモリを要求したプロセスだけを止めるか、RAM が空くのを待つ可能性がある。
  B. It may start an extra server automatically, or it may pass the requests to another one.
     自動で別のサーバーを起動するか、要求を別のサーバーに回す可能性がある。
  C. It may shift the extra demand to the CPU, or it may compress the data held in RAM.
     余分な需要を CPU に回すか、RAM の中のデータを圧縮する可能性がある。
  D. It may resort to much slower storage as a substitute for RAM, or it may fail.
     RAMの代わりにはるかに遅いストレージに頼るか、あるいは障害を起こす可能性がある。
  根拠：段落 5「the server will have to use the disk as "memory"」
  解説：段落 5 によると、RAM を 100% 使っているときにプロセスがさらにメモリを求めると、サーバーはディスクを「メモリ」として使わざるを得ず(数千倍遅くなりうる)、最悪の場合クラッシュします。プロセスだけを止める・RAM が空くのを待つ、別のサーバーを起動する・要求を回す、CPU に回す・データを圧縮する、といったことは本文に書かれていません。

Q3（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 7 の「spike」に最も近い意味はどれですか。
  設問：The word "spike" in paragraph 7 is closest in meaning to ...
  A. a sudden and temporary increase
  B. a slow and steady decrease
  C. a planned maintenance period
  D. a failure of a hardware component
  根拠：段落 7「There's also the chance that for some reason you have a spike of usage of your API.」
  解説：「spike」は、バズったりボットが使い始めたりして起きる、使用量の突然で一時的な急増を指します。緩やかな減少、ハードウェア故障、計画メンテナンスは、文脈に合いません。

Q4（purpose）正解 D（検証モデル D）
  設問の和訳：段落 8 で著者が "between 50% to 90%" に言及しているのはなぜですか。
  設問：Why does the author mention "between 50% to 90%" in paragraph 8?
  A. To state the official limit that every cloud provider recommends for production servers.
     すべてのクラウド事業者が本番サーバーに推奨している公式の上限を示すため。
  B. To prove that running servers at 90% is always cheaper than adding an extra server.
     サーバーを90%で動かすほうが、サーバーを追加するよりも常に安いと証明するため。
  C. To show that utilization below 50% is the only way to avoid crashes under heavy load.
     高負荷時のクラッシュを避ける唯一の方法が、使用率を50%未満に保つことだと示すため。
  D. To offer an example target range while admitting that the exact number is somewhat arbitrary.
     例として目標の範囲を示しつつ、正確な数値はやや恣意的なものだと認めるため。
  根拠：段落 8「You could put an arbitrary number to target, for example, something between 50% to 90% of resource utilization.」
  解説：著者は「arbitrary(任意の)な数値」と断ったうえで「例えば」として50%〜90%を挙げており、目標範囲の一例を示す意図です。公式の推奨値だという記述はありません。50%未満が唯一の方法だとも、90%が常に安いとも書かれていません。重要なのはそれらの指標を測って調整することだと述べています。

---- 本文の和訳 ----
### リソース使用率
(1) サーバーはリソースであり、自分のプログラムを使って、CPUの計算時間や利用可能なRAMメモリを消費(活用)することができます。
(2) システムリソースをどのくらい消費・活用したいでしょうか。「あまり使わなくていい」と考えがちかもしれませんが、実際には、クラッシュしない範囲でできるだけ多く使いたいはずです。
(3) 3台のサーバーにお金を払っているのに、RAMとCPUをほんの少ししか使っていないなら、おそらくお金を無駄にしており、サーバーの電力も無駄にしているでしょう。
(4) その場合は、サーバーを2台だけにして、リソース(CPU、メモリ、ディスク、ネットワーク帯域など)をより高い割合で使うほうがよいかもしれません。
(5) 一方、サーバーが2台あり、CPUとRAMを100%使っている場合、いずれあるプロセスがさらにメモリを要求し、サーバーはディスクを「メモリ」として使わなければならなくなる(数千倍遅くなることもあります)か、最悪の場合クラッシュします。あるいは、あるプロセスが計算を行う必要があるのに、CPUが再び空くまで待たなければならないこともあります。
(6) この場合は、サーバーをもう1台追加して、そこでいくつかのプロセスを動かし、すべてのプロセスに十分なRAMとCPU時間が行き渡るようにするほうがよいでしょう。
(7) また、何らかの理由でAPIの使用量が急増する可能性もあります。バズったのかもしれませんし、他のサービスやボットが使い始めたのかもしれません。そうした場合に備えて、余分なリソースを確保しておきたいこともあるでしょう。
(8) 目標とする数値は任意に決めることができます。たとえば、リソース使用率で50%から90%の間などです。重要なのは、これらがおそらく測定すべき主要な指標であり、デプロイを微調整するために使うものだということです。
(9) `htop` のようなシンプルなツールを使えば、サーバーで使われているCPUとRAM、または各プロセスが使っている量を確認できます。あるいは、サーバー間に分散させることもできる、より複雑な監視ツールを使うこともできます。

---- 用語集 ----
  - consume（段落 1）：(資源を)消費する
  - utilize（段落 1）：(資源などを)活用する、使う
  - computation（段落 1）：計算、演算処理
  - in reality（段落 2）：実際には
  - crashing（段落 2）：(システムが)クラッシュする、落ちる
  - paying for（段落 3）：〜の代金を支払う
  - bandwidth（段落 4）：帯域幅(一度に送れるデータ量)
  - On the other hand（段落 5）：一方で、他方では
  - at some point（段落 5）：いずれ、どこかの時点で
  - ask for（段落 5）：〜を要求する、求める
  - spike（段落 7）：(使用量などの)急増、スパイク
  - went viral（段落 7）：急速に拡散して話題になる、バズる
  - arbitrary（段落 8）：任意の、恣意的な(厳密な根拠のない)
  - tweak（段落 8）：微調整する
  - deployments（段落 8）：デプロイ(本番環境への配置・展開)
  - distributed（段落 9）：分散された


========== 問題 2412：Design（Normal・231 語）==========

Q1（detail）正解 B（検証モデル B）
  設問の和訳：本文によると、FastAPI の利点が「virtually all editors」で機能するはずだと言えるのはなぜですか。
  設問：According to the passage, why should FastAPI's benefits work in virtually all editors?
  A. The author also tested FastAPI directly in every other editor that developers commonly use.
     著者は、開発者がよく使う他のすべてのエディタでも FastAPI を直接テストした。
  B. Most other editors behave in a comparable way to the ones the author tested.
     他のエディタの大半は、著者がテストしたエディタと同じように動作する。
  C. Other editors were built to copy the behavior of PyCharm and VS Code exactly.
     他のエディタは PyCharm と VS Code の動作を正確に真似るように作られた。
  D. Jedi based editors are used by nearly all Python developers according to the survey.
     調査によれば、Jedi ベースのエディタはほぼすべての Python 開発者に使われている。
  根拠：段落 4「And as most of the other editors tend to work similarly, all its benefits should work for virtually all editors.」
  解説：段落 4 で、他のエディタの大半は似た動作をする傾向があるため、FastAPI の利点はほぼすべてのエディタで機能するはずだと述べられています。著者が全エディタでテストしたとは書かれておらず、テスト対象は 80% の開発者が使うエディタです。Jedi ベースのエディタが大半の開発者に使われているという記述や、他のエディタが PyCharm や VS Code を真似て作られたという記述もありません。

Q2（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 8 の「compliant with」に最も近い意味はどれですか。
  設問：The phrase "compliant with" in paragraph 8 is closest in meaning to ...
  A. being replaced by
  B. competing against
  C. following the rules of
  D. depending entirely on
  根拠：段落 8「Then I contributed to it, to make it fully compliant with JSON Schema, to support different ways to define constraint declarations, and to improve editor support」
  解説：「compliant with JSON Schema」は JSON Schema の仕様に従っている、つまり準拠しているという意味です。したがって「following the rules of」が最も近いです。競合や依存、置き換えの意味ではありません。

Q3（main_idea）正解 B（検証モデル B）
  設問の和訳：この文章の主旨は何ですか。
  設問：What is the main idea of this passage?
  A. The author surveyed Python developers about editors and then chose the framework's main features.
     著者は、エディタについて Python 開発者に調査を行い、その後フレームワークの主な機能を選んだ。
  B. The author planned the developer experience and prepared key dependencies before writing FastAPI itself.
     著者は、FastAPI 本体を書く前に、開発者体験を設計し、主要な依存関係を整えた。
  C. The author built FastAPI first and then tested it in editors used by most Python developers.
     著者はまず FastAPI を作り、その後、大半の Python 開発者が使うエディタでテストした。
  D. The author replaced Pydantic and Starlette with custom tools after testing several popular editors.
     著者は、いくつかの人気エディタでテストした後、Pydantic と Starlette を独自ツールに置き換えた。
  根拠：段落 10「By the time I started creating FastAPI itself, most of the pieces were already in place」
  解説：著者はまず理想の開発者向け API をエディタで試して設計し、Pydantic を選んで改善し、Starlette にも貢献しました。そして FastAPI 本体の作成を始めた時には、ほとんどの準備が整っていました。テストは FastAPI を作る前の設計段階で行われており、Pydantic と Starlette は置き換えられず要件として使われています。調査は著者が行ったものではなく、既存の Python Developer Survey を参照しただけです。

---- 本文の和訳 ----
### 設計
(1) その後、私は、(FastAPI を使う開発者として)ユーザーの立場で自分が欲しいと思う開発者向けの「API」の設計に時間を費やしました。
(2) 私は、最も人気のある Python エディタである PyCharm、VS Code、Jedi ベースのエディタで、いくつかのアイデアを試しました。
(3) 直近の Python Developer Survey によると、これでユーザーの約 80% をカバーできます。
(4) つまり、FastAPI は Python 開発者の 80% が使うエディタで特にテストされているということです。また、他のエディタの大半も同様に動作する傾向があるため、FastAPI の利点はほぼすべてのエディタで機能するはずです。
(5) そうすることで、コードの重複を可能な限り減らし、あらゆる場所で補完や型チェック、エラーチェックなどを利用できるようにする最善の方法を見つけられました。
(6) これらはすべて、すべての開発者にとって最高の開発体験を提供する形で実現されています。
### 要件
(7) いくつかの代替案をテストした後、私はその利点から Pydantic を使うことに決めました。
(8) その後、JSON Schema に完全に準拠させ、制約宣言をさまざまな方法で定義できるようにし、複数のエディタでのテストに基づいてエディタのサポート(型チェック、オートコンプリート)を改善するために、Pydantic に貢献しました。
(9) 開発中には、もう一つの主要な要件である Starlette にも貢献しました。
### 開発
(10) FastAPI 本体の作成を始める頃には、ほとんどの部品がすでに整っていました。設計は定まり、要件とツールは準備でき、標準や仕様に関する知識も明確で新鮮な状態でした。

---- 用語集 ----
  - specifically（段落 4）：特に、明確にそれを目的として
  - tend to（段落 4）：〜する傾向がある
  - virtually（段落 4）：事実上、ほぼ
  - duplication（段落 5）：重複
  - completion（段落 5）：(コードの)補完
  - alternatives（段落 7）：代替案、他の選択肢
  - contributed to（段落 8）：(プロジェクトなどに)貢献する、コードを提供する
  - compliant with（段落 8）：〜に準拠した
  - constraint（段落 8）：制約
  - based on（段落 8）：〜に基づいて
  - in place（段落 10）：用意されて、整って
  - specifications（段落 10）：仕様(書)


========== 問題 2376：More technical details（Normal・241 語）==========

Q1（main_idea）正解 B（検証モデル B）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. It describes how FastAPI converts regular functions into async functions automatically.
     FastAPI が通常の関数を自動的に async 関数へ変換する仕組みを説明している。
  B. It explains how to call the first async function and how to write async code without FastAPI.
     最初の async 関数をどう呼ぶか、そして FastAPI なしで async コードをどう書くかを説明している。
  C. It introduces the path operation function as a replacement for AnyIO in advanced projects.
     高度なプロジェクトで AnyIO に代わるものとしてパスオペレーション関数を紹介している。
  D. It compares Trio and asyncio and recommends which one to choose for a new project.
     Trio と asyncio を比較し、新しいプロジェクトにはどちらを選ぶべきかを勧めている。
  根拠：段落 5「But if you want to use `async` / `await` without FastAPI, you can do it as well.」
  解説：この節は、最初の async 関数をどう呼ぶかという問題を提示し、FastAPI を使わずに async/await を使う方法(AnyIO や Asyncer)を紹介しています。Trio と asyncio の比較や推奨はなく、FastAPI が関数を自動変換するという記述もありません。パスオペレーション関数は AnyIO の代替として紹介されているわけでもありません。

Q2（detail）正解 D（検証モデル D）
  設問の和訳：この文章によると、FastAPI を使う場合、「最初の」async 関数はどのように扱われますか。
  設問：According to the passage, how is the "first" async function handled when you use FastAPI?
  A. The first async function must be declared with a plain `def` so that it can be run.
     最初の async 関数は、実行できるようにするために通常の `def` で宣言しなければならない。
  B. The first async function is created by Asyncer, and developers cannot write it themselves.
     最初の async 関数は Asyncer によって作られ、開発者自身は書くことができない。
  C. The first async function is started by AnyIO, which is built into every FastAPI project.
     最初の async 関数は AnyIO によって開始され、AnyIO はすべての FastAPI プロジェクトに組み込まれている。
  D. The first async function is supplied by the path operation function, so developers need not handle it.
     最初の async 関数はパスオペレーション関数が担うので、開発者はそれを扱う必要がない。
  根拠：段落 4「If you are working with FastAPI you don't have to worry about that, because that "first" function will be your path operation function, and FastAPI will know how to do the right thing.」
  解説：段落 4 によると、FastAPI を使う場合は「最初の」関数がパスオペレーション関数になり、FastAPI が適切に処理するため、開発者は心配する必要がありません。最初の関数を通常の `def` で宣言するという記述はなく、AnyIO が最初の関数を開始するとも、Asyncer が作るとも書かれていません。

Q3（vocabulary）正解 D（検証モデル D）
  設問の和訳：段落 6 の「compatible」に最も近い意味はどれですか。
  設問：The word "compatible" in paragraph 6 is closest in meaning to ...
  A. in competition with
  B. unrelated to
  C. faster than
  D. able to work with
  根拠：段落 6「Starlette (and FastAPI) are based on AnyIO, which makes it compatible with both Python's standard library asyncio and Trio.」
  解説：「compatible with」は「〜と一緒に使える、互換性がある」という意味で、「able to work with」が最も近いです。AnyIO によって asyncio と Trio の両方で動く、という文脈です。「in competition with」(〜と競合する)・「unrelated to」(〜と関係がない)は両方で動くことと逆の向きの意味で、「faster than」(〜より速い)は速さの話で、どれも文脈に合いません。

---- 本文の和訳 ----
### さらに技術的な詳細
(1) `await` は `async def` で定義された関数の中でしか使えないことに気づいたかもしれません。
(2) しかし同時に、`async def` で定義された関数は「await」される必要があります。そのため、`async def` の関数も、`async def` で定義された関数の中でしか呼び出せません。
(3) では、鶏と卵の問題ですが、最初の `async` 関数はどうやって呼び出すのでしょうか?
(4) FastAPI を使っている場合は、それを心配する必要はありません。その「最初の」関数はパスオペレーション関数になり、FastAPI が適切に処理してくれるからです。
(5) しかし、FastAPI なしで `async` / `await` を使いたい場合も、それは可能です。
### 独自の async コードを書く
(6) Starlette(および FastAPI)は AnyIO をベースにしており、そのため Python の標準ライブラリである asyncio と Trio の両方と互換性があります。
(7) 特に、より高度なパターンを必要とする高度な並行処理のユースケースでは、自分のコードで AnyIO を直接使うことができます。
(8) また、たとえ FastAPI を使っていなくても、AnyIO を使って独自の async アプリケーションを書くことで、高い互換性を確保し、その利点(例:構造化された並行処理)を得ることができます。
(9) 私は AnyIO の上に、型アノテーションを少し改善し、より良い自動補完やインラインエラーなどを得られるようにする薄いレイヤーとして、別のライブラリを作りました。また、async コードを理解して自分で書けるようになるための、わかりやすい入門とチュートリアルもあります。それが Asyncer です。async コードを通常の(ブロッキング/同期の)コードと組み合わせる必要がある場合に、特に役立ちます。

---- 用語集 ----
  - awaited（段落 2）：await される(await 式で待機される)
  - the egg and the chicken（段落 3）：鶏と卵の問題(どちらが先か決められない循環的な状況)
  - worry about（段落 4）：~を心配する、気にする
  - path operation function（段落 4）：パスオペレーション関数(FastAPI でエンドポイントを処理する関数)
  - based on（段落 6）：~に基づいている
  - compatible（段落 6）：互換性のある、併用できる
  - standard library（段落 6）：標準ライブラリ
  - In particular（段落 7）：特に
  - concurrency（段落 7）：並行性、並行処理
  - use cases（段落 7）：ユースケース、使用場面
  - structured concurrency（段落 8）：構造化された並行処理(タスクの生存期間を構造で管理する並行処理の考え方)
  - on top of（段落 9）：~の上に構築された、~を土台にして
  - thin layer（段落 9）：薄い層(既存のものの上に少しだけ機能を足す層)
  - type annotations（段落 9）：型アノテーション、型注釈
  - autocompletion（段落 9）：自動補完
  - inline errors（段落 9）：エディタ上にその場で表示されるエラー
  - combine（段落 9）：組み合わせる
  - blocking（段落 9）：ブロッキングの(処理が終わるまで待つ)


========== 問題 3165：Namespaces of Services（Easy・217 語）==========

Q1（main_idea）正解 D（検証モデル D）
  設問の和訳：「Namespaces of Services」のセクションの要点は何ですか。
  設問：What is the main point of the section "Namespaces of Services"?
  A. A query without a namespace searches every namespace in the cluster and returns all matching Services.
     名前空間なしのクエリはクラスタ内のすべての名前空間を検索し、一致するServiceをすべて返す。
  B. A query for a Service is answered by kubelet directly instead of by the cluster's DNS records.
     Serviceへのクエリは、クラスタのDNSレコードではなくkubeletが直接応答する。
  C. A query with a namespace is blocked unless the Pod has been given special access to that namespace.
     名前空間付きのクエリは、Podがその名前空間への特別なアクセス権を持たない限りブロックされる。
  D. A query without a namespace only covers the Pod's own namespace, so other namespaces must be named.
     名前空間なしのクエリはPod 自身の名前空間のみが対象なので、他の名前空間は明示する必要がある。
  根拠：段落 4「DNS queries that don't specify a namespace are limited to the Pod's namespace.」
  解説：段落 4 によると、名前空間を指定しないDNSクエリはPod自身の名前空間に限定され、他の名前空間のServiceにアクセスするにはクエリで名前空間を指定します。すべての名前空間を検索するという内容や、アクセス権でブロックされるという内容は述べられていません。また、kubeletはPodのDNS設定を行うだけで、クエリに直接応答するとは書かれていません。

Q2（detail）正解 A（検証モデル A）
  設問の和訳：段落 8 によると、`data` のような短いクエリを展開するのに使われるのは何ですか。
  設問：According to paragraph 8, what is used to expand a short query such as `data`?
  A. the `search` option in the Pod's `/etc/resolv.conf` file
     Pod の `/etc/resolv.conf` ファイルの `search` オプション
  B. the `nameserver` line that kubelet adds to each Service
     kubelet が各 Service に足す `nameserver` の行
  C. the list of Services that the `prod` namespace publishes
     `prod` 名前空間が公開する Service の一覧
  D. the DNS records that the cluster creates for each Pod
     クラスタが各 Pod に作る DNS レコード
  根拠：段落 8「The values of the `search` option are used to expand queries.」
  解説：段落 8 に「The values of the `search` option are used to expand queries.」とあり、短いクエリは Pod の `/etc/resolv.conf` の `search` オプションの値で展開されます。kubelet が Service に足す `nameserver` の行、`prod` 名前空間の Service の一覧、Pod の DNS レコードで展開するとは、本文に書かれていません。

Q3（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 8 の「expanded」に最も近い意味はどれですか。
  設問：The word "expanded" in paragraph 8 is closest in meaning to ...
  A. turned into a longer, fuller name
  B. saved in a cache for later reuse
  C. divided into several separate requests
  D. encrypted before being sent to the server
  根拠：段落 8「For example, a query for just `data` may be expanded to `data.test.svc.cluster.local`.」
  解説：段落 8 では、`data` だけのクエリが `data.test.svc.cluster.local` に expanded されるとあり、短い名前が検索ドメインを付けた完全な名前に変わることを意味します。キャッシュ、複数リクエストへの分割、暗号化といった内容は書かれていません。

---- 本文の和訳 ----
(1) Kubernetes は Service と Pod に対して DNS レコードを作成します。IP アドレスの代わりに、一貫した DNS 名で Service に接続できます。
(2) Kubernetes は、DNS の設定に使われる Pod と Service の情報を公開します。kubelet は Pod の DNS を設定し、実行中のコンテナが IP ではなく名前で Service を検索できるようにします。
(3) クラスタ内で定義された Service には DNS 名が割り当てられます。デフォルトでは、クライアント Pod の DNS 検索リストには、その Pod 自身の名前空間とクラスタのデフォルトドメインが含まれます。
### Service の名前空間
(4) DNS クエリは、クエリを発行する Pod の名前空間によって異なる結果を返すことがあります。名前空間を指定しない DNS クエリは、その Pod の名前空間に限定されます。他の名前空間の Service にアクセスするには、DNS クエリで名前空間を指定します。
(5) 例として、`test` 名前空間にある Pod を考えます。`data` Service は `prod` 名前空間にあります。
(6) `data` に対するクエリは、Pod の `test` 名前空間を使うため、結果を返しません。
(7) `data.prod` に対するクエリは、名前空間を指定しているため、意図した結果を返します。
(8) DNS クエリは、Pod の `/etc/resolv.conf` を使って展開されることがあります。kubelet は Pod ごとにこのファイルを設定します。たとえば、`data` だけのクエリは `data.test.svc.cluster.local` に展開されることがあります。`search` オプションの値がクエリの展開に使われます。DNS クエリについて詳しくは、`resolv.conf` のマニュアルページを参照してください。
(9) 要約すると、test 名前空間の Pod は、`data.prod` または `data.prod.svc.cluster.local` のどちらでも正常に名前解決できます。

---- 用語集 ----
  - consistent（段落 1）：一貫した、変わらない
  - publishes（段落 2）：(情報を)公開する、提供する
  - look up（段落 2）：(名前などを引いて)調べる、検索する
  - rather than（段落 2）：〜ではなく、〜の代わりに
  - By default（段落 3）：デフォルトでは、何も設定しなければ
  - search list（段落 3）：検索リスト(名前解決時に順に試すドメインの一覧)
  - specify（段落 4）：明示的に指定する
  - limited to（段落 4）：〜に限定される
  - intended（段落 7）：意図した、期待どおりの
  - expanded（段落 8）：(短い名前が完全な名前に)展開される
  - In summary（段落 9）：要約すると、まとめると
  - resolve（段落 9）：(名前を)解決する、IPアドレスに変換する


========== 問題 3300：Communicating with Daemon Pods（Normal・253 語）==========

Q1（detail）正解 C（検証モデル C）
  設問の和訳：「Push」パターンでは、DaemonSetのPodはどのように動作しますか。
  設問：In the "Push" pattern, how do the DaemonSet Pods work?
  A. The Pods are exposed through a headless service that returns multiple A records.
     Podは複数のAレコードを返すヘッドレスサービスを通じて公開される。
  B. The Pods use a `hostPort` so that clients can reach them by node IP.
     Podは `hostPort` を使い、クライアントがノードIPでPodに到達できる。
  C. The Pods send data out to another service, so no clients connect to them.
     Podが別のサービスへデータを送信するため、Podに接続するクライアントは存在しない。
  D. The Pods are reached through a service limited to the same node by a traffic policy.
     Podは、トラフィックポリシーによって同じノードに限定されたサービスを通じて到達される。
  根拠：段落 2「Pods in the DaemonSet are configured to send updates to another service, such as a stats database. They do not have clients.」
  解説：「Push」パターンでは、Podが統計データベースなど別のサービスに更新情報を送信し、Podにはクライアントがいません。`hostPort` はNodeIPとKnown Port、ヘッドレスサービスはDNS、トラフィックポリシーはServiceのパターンの説明であり、Pushではありません。

Q2（detail）正解 D（検証モデル D）
  設問の和訳：段落 8 によると、新しいDaemonSetは、置き換えが必要な既存の孤立したPodをどうしますか。
  設問：According to paragraph 8, what does a new DaemonSet do with existing orphaned Pods that need replacing?
  A. It ignores them and waits for a manual restart.
     それらを無視し、手動での再起動を待つ。
  B. It deletes them immediately from every node.
     すべてのノードからそれらをただちに削除する。
  C. It keeps them unchanged even if they need replacing.
     置き換えが必要でも、そのまま変更せずに保持する。
  D. It replaces them in line with its `updateStrategy`.
     `updateStrategy` に従ってそれらを置き換える。
  根拠：段落 8「If any Pods need replacing the DaemonSet replaces them according to its `updateStrategy`.」
  解説：段落 8 によると、新しいDaemonSetが既存のPodを引き継いだ後、置き換えが必要なPodは `updateStrategy` に従って置き換えられます。即時削除や手動再起動待ちとは書かれておらず、置き換えが必要なのに放置されるわけでもありません。

Q3（vocabulary）正解 D（検証モデル D）
  設問の和訳：段落 8 の「adopts」に最も近い意味はどれですか。
  設問：The word "adopts" in paragraph 8 is closest in meaning to ...
  A. inspects
  B. duplicates
  C. removes
  D. takes over
  根拠：段落 8「the new DaemonSet adopts the existing Pods」
  解説：「adopts」はここで、既存のPodを引き継いで自分の管理下に置くという意味で、「takes over」が最も近いです。削除（removes）、複製（duplicates）、検査（inspects）のいずれでもありません。

---- 本文の和訳 ----
### Daemon Podとの通信
(1) DaemonSet内のPodと通信するための考えられるパターンには、次のようなものがあります。
(2) Push: DaemonSet内のPodは、統計データベースなどの別のサービスに更新情報を送信するように設定されます。クライアントは存在しません。
(3) NodeIPとKnown Port: DaemonSet内のPodは `hostPort` を使用できるため、ノードのIPを介してPodに到達できます。クライアントは何らかの方法でノードIPのリストを把握しており、ポートは慣例によって知っています。
(4) DNS: 同じPodセレクターを持つヘッドレスサービスを作成し、`endpoints` リソースを使ってDaemonSetを検出するか、DNSから複数のAレコードを取得します。
(5) Service: 同じPodセレクターを持つServiceを作成し、そのServiceを使ってランダムなノード上のデーモンに到達します。同じノード上のPodに限定するには、Service Internal Traffic Policyを使用します。
### DaemonSetの更新
(6) ノードのラベルが変更されると、DaemonSetは新たに一致するようになったノードにPodを速やかに追加し、新たに一致しなくなったノードからPodを削除します。
(7) DaemonSetが作成するPodは変更できます。ただし、Podではすべてのフィールドを更新できるわけではありません。また、次にノードが作成されるとき（同じ名前であっても）、DaemonSetコントローラーは元のテンプレートを使用します。
(8) DaemonSetは削除できます。`kubectl` で `--cascade=orphan` を指定すると、Podはノード上に残されます。その後、同じセレクターを持つ新しいDaemonSetを作成すると、新しいDaemonSetは既存のPodを引き継ぎます。置き換えが必要なPodがある場合、DaemonSetは `updateStrategy` に従ってそれらを置き換えます。
(9) DaemonSetに対してローリングアップデートを実行できます。

---- 用語集 ----
  - DaemonSet（段落 1）：各ノードでPodを動かすKubernetesのリソース
  - configured to（段落 2）：〜するように設定されている
  - reachable（段落 3）：到達できる、接続できる
  - by convention（段落 3）：慣例として
  - headless service（段落 4）：ヘッドレスサービス（クラスタIPを持たないService）
  - retrieve（段落 4）：取得する
  - random（段落 5）：無作為の、任意の
  - limit to（段落 5）：〜に限定する
  - promptly（段落 6）：速やかに、すぐに
  - newly（段落 6）：新たに
  - modify（段落 7）：変更する
  - cascade（段落 8）：連鎖的な削除（従属リソースへの伝播）
  - subsequently（段落 8）：その後、続いて
  - adopts（段落 8）：（既存のPodを）引き継いで管理下に置く
  - according to（段落 8）：〜に従って
  - rolling update（段落 9）：ローリングアップデート（順次更新）


========== 問題 2678：Extensions（Normal・291 語）==========

Q1（main_idea）正解 D（検証モデル D）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. It explains how the kubelet and kubectl execute binary plugins on every node in a cluster.
     kubelet と kubectl がクラスター内のすべてのノードでバイナリプラグインをどのように実行するかを説明している。
  B. It shows how cluster administrators install hosted Kubernetes distributions with extensions already included.
     クラスター管理者が、拡張機能がすでに含まれたホスト型の Kubernetes ディストリビューションをどのようにインストールするかを示している。
  C. It compares webhooks with the asynchronous notifications used by systems outside the Kubernetes ecosystem.
     ウェブフックを、Kubernetes のエコシステム外のシステムで使われる非同期通知と比較している。
  D. It introduces Kubernetes extensions and the patterns used to build them, like controllers and webhooks.
     Kubernetes の拡張機能と、コントローラーやウェブフックなど、それを構築するために使われるパターンを紹介している。
  根拠：段落 1「Extensions are software components that extend and deeply integrate with Kubernetes.」
  解説：この文章は拡張機能とは何かを説明したうえで、コントローラーパターン、ウェブフック、バイナリプラグインといった作り方のパターンを紹介しています。ホスト型ディストリビューションのインストール方法は扱っておらず、事前インストール済みであることに触れるだけです。ウェブフックと非同期通知の比較は一部の説明にすぎません。kubelet と kubectl のプラグイン実行も例として挙げられているだけで、全体の主題ではありません。

Q2（detail）正解 C（検証モデル C）
  設問の和訳：段落 4 によると、コントローラーは通常オブジェクトに対して何を行いますか。
  設問：According to paragraph 4, what does a controller typically do with an object?
  A. It reads an object's `.status`, always performs an action, and then rewrites the object's `.spec`.
     オブジェクトの `.status` を読み、必ず処理を行い、そのオブジェクトの `.spec` を書き換える。
  B. It waits for a webhook backend to send a one-way notification, then deletes the object's `.spec`.
     ウェブフックバックエンドからの一方向の通知を待ち、そのオブジェクトの `.spec` を削除する。
  C. It inspects an object's `.spec`, optionally takes action, and then writes its results back to `.status`.
     オブジェクトの `.spec` を調べ、必要に応じて処理を行い、その結果を `.status` に書き戻す。
  D. It installs a binary plugin on the kubelet, then copies the object's `.spec` into `.status`.
     kubelet にバイナリプラグインをインストールし、そのオブジェクトの `.spec` を `.status` にコピーする。
  根拠：段落 4「Controllers typically read an object's `.spec`, possibly do things, and then update the object's `.status`.」
  解説：段落 4 によると、コントローラーはオブジェクトの `.spec` を読み、場合によっては何らかの処理を行い、その後 `.status` を更新します。`.status` を読んで `.spec` を書き換えるという選択肢は、読み書きの対象が逆です。また処理は「possibly」なので必ず行うわけではありません。ウェブフックの通知を待って `.spec` を削除するという記述や、プラグインのインストールと `.spec` のコピーという記述は、コントローラーパターンの説明にありません。

Q3（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 2 の「author」に最も近い意味はどれですか。
  設問：The word "author" in paragraph 2 is closest in meaning to ...
  A. write
  B. review
  C. approve
  D. publish
  根拠：段落 2「even fewer users will need to author new ones」
  解説：「author new ones」の「ones」は新しい拡張機能を指し、ここでの「author」は「作成する、書く」という動詞です。拡張機能をインストールする必要のある人は少なく、新しく作る必要のある人はさらに少ない、という流れなので「write」が最も近い意味です。「approve」「publish」「review」は、作成するという意味を含まないため合いません。

---- 本文の和訳 ----
### 拡張機能
(1) 拡張機能は、Kubernetes を拡張し、深く統合されるソフトウェアコンポーネントです。拡張機能によって Kubernetes は、新しい種類のリソースや新しい種類のハードウェアをサポートできるようになります。
(2) 多くのクラスター管理者は、ホスト型またはディストリビューション版の Kubernetes を使っています。これらのクラスターには、拡張機能があらかじめインストールされています。そのため、ほとんどの Kubernetes ユーザーは拡張機能をインストールする必要がなく、新しい拡張機能を作成する必要のあるユーザーはさらに少なくなります。
### 拡張パターン
(3) Kubernetes は、クライアントプログラムを書くことで自動化できるように設計されています。Kubernetes API を読み取る、または書き込むプログラムであれば、どれでも便利な自動化を提供できます。自動化は、クラスター上でも、クラスター外でも実行できます。このドキュメントのガイダンスに従えば、可用性が高く堅牢な自動化を作成できます。自動化は一般的に、ホスト型クラスターやマネージドなインストールも含め、あらゆる Kubernetes クラスターで動作します。
(4) Kubernetes とうまく連携して動作するクライアントプログラムを書くための特定のパターンがあり、これをコントローラーパターンと呼びます。コントローラーは通常、オブジェクトの `.spec` を読み取り、場合によっては何らかの処理を行い、その後そのオブジェクトの `.status` を更新します。
(5) コントローラーは Kubernetes API のクライアントです。Kubernetes がクライアントとなってリモートサービスを呼び出す場合、Kubernetes はこれをウェブフックと呼びます。そのリモートサービスは、ウェブフックバックエンドと呼ばれます。カスタムコントローラーと同様に、ウェブフックも障害点を増やすことになります。
(6) Kubernetes の外では、「ウェブフック」という用語は通常、非同期通知の仕組みを指し、ウェブフックの呼び出しは別のシステムやコンポーネントへの一方向の通知として機能します。Kubernetes のエコシステムでは、同期的な HTTP 呼び出しであっても、しばしば「ウェブフック」と呼ばれます。
(7) ウェブフックモデルでは、Kubernetes はリモートサービスにネットワークリクエストを送ります。もう一つのバイナリプラグインモデルでは、Kubernetes はバイナリ(プログラム)を実行します。バイナリプラグインは、kubelet(たとえば CSI ストレージプラグインや CNI ネットワークプラグイン)や kubectl(「Extend kubectl with plugins」を参照)で使われています。

---- 用語集 ----
  - integrate with（段落 1）：〜と統合される、〜と連携する
  - hosted（段落 2）：ホスト型の、事業者が運用・提供する
  - come with（段落 2）：〜が付属している、〜が標準で含まれている
  - pre-installed（段落 2）：あらかじめインストールされた
  - author（段落 2）：(ソフトウェアなどを)作成する、書く
  - guidance（段落 3）：指針、手引き
  - highly available（段落 3）：可用性の高い
  - robust（段落 3）：堅牢な、障害に強い
  - calls out to（段落 5）：〜を外部呼び出しする
  - webhook（段落 5）：ウェブフック(イベント発生時に外部サービスを呼び出す仕組み)
  - point of failure（段落 5）：障害点(そこが壊れると問題が起きる箇所)
  - refers to（段落 6）：〜を指す、〜のことを意味する
  - asynchronous（段落 6）：非同期の
  - serves as（段落 6）：〜として機能する、〜の役割を果たす
  - ecosystem（段落 6）：エコシステム(関連するツールや利用者を含む全体環境)
  - synchronous（段落 6）：同期の(応答を待つ)
  - callouts（段落 6）：外部への呼び出し


========== 問題 3407：Resizing Pods（Easy・229 語）==========

Q1（main_idea）正解 D（検証モデル D）
  設問の和訳：このセクションの主な目的は何ですか。
  設問：What is the main purpose of this section?
  A. It explains how to restart containers automatically when their memory runs out.
     メモリが不足したときにコンテナを自動的に再起動する方法を説明している。
  B. It explains how to add new kinds of infrastructure resources to a cluster.
     クラスターに新しい種類のインフラリソースを追加する方法を説明している。
  C. It explains how to change a Pod's QoS class by resizing its containers.
     コンテナをリサイズすることでPodのQoSクラスを変更する方法を説明している。
  D. It explains how to change the CPU and memory of a Pod without recreating it.
     Podを再作成せずに、そのCPUとメモリを変更する方法を説明している。
  根拠：段落 2「You can resize a Pod's container-level CPU and memory resources without recreating the Pod.」
  解説：この文章はPodのCPUとメモリを変更する方法、特にPodを再作成せずに行うin-placeリサイズを中心に説明しています。インフラリソースの追加は扱っておらず、他のリソースには別の手法が必要と述べるだけです。QoSクラスはリサイズで変更できないと書かれているため誤りです。メモリ不足時の自動再起動についての記述もありません。

Q2（detail）正解 B（検証モデル B）
  設問の和訳：この文章によると、PodのQoSクラスについて正しいものはどれですか。
  設問：According to the passage, what is true of a Pod's QoS class?
  A. It is recalculated whenever the kubelet applies new resource values.
     kubeletが新しいリソース値を適用するたびに再計算される。
  B. It cannot be altered through resizing after the Pod has been created.
     Podの作成後は、リサイズによって変更することはできない。
  C. It can be altered only if the container's `resizePolicy` allows a restart.
     コンテナの `resizePolicy` が再起動を許可している場合にのみ変更できる。
  D. It switches automatically when CPU is increased but memory stays the same.
     CPUが増え、メモリが変わらない場合に自動的に切り替わる。
  根拠：段落 7「The Pod's Quality of Service (QoS) class is determined at creation and cannot be changed by resizing.」
  解説：段落 7によると、QoSクラスは作成時に決まり、リサイズでは変更できません。kubeletが適用時に再計算するという記述や、CPUとメモリの変化で自動的に切り替わるという記述はありません。`resizePolicy` はコンテナの再起動が必要かどうかを設定するもので、QoSクラスの変更とは無関係です。

Q3（vocabulary）正解 B（検証モデル B）
  設問の和訳：段落 4 の「indicate」に最も近い意味はどれですか。
  設問：The word "indicate" in paragraph 4 is closest in meaning to ...
  A. delays
  B. shows
  C. hides
  D. replaces
  根拠：段落 4「The Pod conditions `PodResizePending` and `PodResizeInProgress` (described in Pod conditions) indicate the status of the resize operation.」
  解説：「indicate」はここでは「示す」の意味で、Podのconditionsがリサイズ操作の状況を表していることを述べています。「hides」(隠す)は逆の意味です。「delays」や「replaces」は文脈に合いません。

---- 本文の和訳 ----
### Podのリサイズ
(1) Kubernetesは、作成後のPodに割り当てられるCPUとメモリのリソースを変更することをサポートしています。(それ以外のインフラリソースについては、そのリソースに固有の別の手法を使う必要があります。)CPU とメモリのリサイズの主な方法の 1 つが、Pod のインプレースリサイズです。
### Podのin-placeリサイズ
(2) Podを再作成せずに、Podのコンテナレベルのcpuとメモリのリソースをリサイズできます。これはin-place Pod vertical scaling(Podの垂直スケーリング)とも呼ばれます。これにより、実行中のコンテナのリソース割り当てを調整でき、場合によってはアプリケーションの中断を避けられます。
(3) Podレベルでリソースを指定している場合は、それらもin-placeでリサイズできます。詳細については、「Podに割り当てられたCPUとメモリのリソースのリサイズ」を参照してください。
(4) in-placeリサイズを行うには、`/resize` サブリソースを使ってPodのdesired state(望ましい状態)を更新します。その後、kubeletが新しいリソース値を実行中のコンテナに適用しようとします。Podのcondition `PodResizePending` と `PodResizeInProgress`(Pod conditionsで説明)が、リサイズ操作の状況を示します。リサイズのステータスの詳細については、「Container Resize Status」を参照してください。
(5) in-placeリサイズで考慮すべき主な点:
(6) in-placeでリサイズできるのは、CPUとメモリのリソースだけです。
(7) PodのQuality of Service(QoS)クラスは作成時に決定され、リサイズによって変更することはできません。
(8) コンテナの仕様にある `resizePolicy` を使って、リサイズ時にコンテナの再起動を必要とするかどうかを設定できます。
(9) in-placeリサイズの実行手順の詳細については、「コンテナに割り当てられたCPUとメモリのリソースのリサイズ」を参照してください。

---- 用語集 ----
  - allocated to（段落 1）：〜に割り当てられた
  - infrastructure（段落 1）：インフラ、基盤
  - approaches（段落 1）：手法、アプローチ
  - recreating（段落 2）：作り直す
  - in-place（段落 2）：その場での、再作成せずに行う
  - vertical scaling（段落 2）：垂直スケーリング(1つのリソースの性能を増減させること)
  - allocation（段落 2）：割り当て
  - potentially（段落 2）：場合によっては、潜在的に
  - disruption（段落 2）：中断、混乱
  - desired state（段落 4）：望ましい状態、期待される状態
  - attempts to（段落 4）：〜しようと試みる
  - indicate（段落 4）：示す
  - considerations（段落 5）：考慮すべき点
  - is determined at（段落 7）：〜の時点で決定される
  - configure（段落 8）：設定する


========== 問題 3327：Termination of Job pods（Hard・252 語）==========

Q1（detail）正解 A（検証モデル A）
  設問の和訳：段落 2 によると、`terminationGracePeriodSeconds` のような要因は何をする可能性がありますか。
  設問：According to paragraph 2, what can factors like `terminationGracePeriodSeconds` do?
  A. They can make the delay longer before all Pods stop and the terminal condition is added.
     すべての Pod が停止して終了状態の条件が追加されるまでの遅延を長くする可能性がある。
  B. They can prevent a Job from meeting its success criteria until all Pods have restarted.
     すべての Pod が再起動するまで、Job が成功基準を満たせなくなる可能性がある。
  C. They can make the Job controller skip the `FailureTarget` condition when a Job fails.
     Job が失敗したときに、Job コントローラーが `FailureTarget` 条件の追加を省略する可能性がある。
  D. They can make the delay longer between the terminal condition being added and Pods stopping.
     終了状態の条件が追加されてから Pod が停止するまでの遅延を長くする可能性がある。
  根拠：段落 2「Factors like `terminationGracePeriodSeconds` might increase the amount of time from the moment that the Job controller adds the `FailureTarget` condition or the `SuccessCriteriaMet` condition to the moment that all of the Job Pods terminate and the Job controller adds a terminal condition (`Failed` or `Complete`).」
  解説：段落 2 によると、`terminationGracePeriodSeconds` のような要因により、`FailureTarget` や `SuccessCriteriaMet` が追加されてから、すべての Pod が終了して最終条件(`Failed` か `Complete`)が追加されるまでの時間が延びる可能性があります。順序が逆の選択肢は誤りです。また `FailureTarget` の追加を省略するという記述や、Pod の再起動を待つという記述は本文にありません。

Q2（detail）正解 A（検証モデル A）
  設問の和訳：段落 4 で、`FailureTarget` が現れた時点で失敗した Job を置き換える場合のリスクとして筆者は何を述べていますか。
  設問：What risk does the author describe in paragraph 4 of replacing a failed Job when `FailureTarget` appears?
  A. Pods from the failed Job and the replacement Job might run together and consume additional resources.
     失敗した Job と代替 Job の Pod が同時に動き、追加のリソースを消費する可能性がある。
  B. The replacement Job might have to wait until the Job controller removes the `FailureTarget` condition.
     代替 Job は、Job コントローラーが `FailureTarget` 条件を削除するまで待たなければならない可能性がある。
  C. Pods from the replacement Job might be terminated because the failed Job still holds a lock.
     失敗した Job がまだロックを保持しているため、代替 Job の Pod が終了させられる可能性がある。
  D. The replacement Job might use more memory than the failed Job because it has a larger configuration.
     代替 Job は設定が大きいため、失敗した Job よりも多くのメモリを使う可能性がある。
  根拠：段落 4「If you replace the failed Job when the `FailureTarget` condition appears, your replacement Job runs sooner, but could result in Pods from the failed and the replacement Job running at the same time, using extra compute resources.」
  解説：段落 4 では、`FailureTarget` 条件が現れた時点で失敗した Job を置き換えると、代替 Job は早く動くが、失敗した Job と代替 Job の Pod が同時に動き、余分な計算リソースを使う可能性があると述べています。他の選択肢のような設定の大きさ、条件の削除待ち、ロックの話は本文にありません。

Q3（purpose）正解 B（検証モデル B）
  設問の和訳：段落 5 で、リソース容量が限られたクラスターについて筆者が触れているのはなぜですか。
  設問：Why does the author mention a cluster with limited resource capacity in paragraph 5?
  A. to explain why the `Failed` condition is added before Pods terminate
     Pod が終了する前に `Failed` 条件が追加される理由を説明するため
  B. to show a situation where waiting for the `Failed` condition is the better choice
     `Failed` 条件を待つほうがよい選択になる状況を示すため
  C. to recommend that all clusters replace failed Jobs as early as possible
     すべてのクラスターで、失敗した Job をできるだけ早く置き換えることを勧めるため
  D. to argue that limited clusters should stop using replacement Jobs entirely
     リソースが限られたクラスターでは代替 Job の使用を完全にやめるべきだと主張するため
  根拠：段落 5「if your cluster has limited resource capacity, you could choose to wait until the `Failed` condition appears on the Job」
  解説：段落 5 は、クラスターのリソース容量が限られている場合に、`Failed` 条件が現れるまで待つという選択肢を示しています。これにより、失敗した Pod がすべて削除されるのを待ってリソースを節約できます。早く置き換えることを全クラスターに勧めているわけではなく、`Failed` が Pod 終了前に追加されるとも述べていません。また代替 Job をやめるべきだとも主張していません。

---- 本文の和訳 ----
### Job Pod の終了
(1) Job が成功基準または失敗基準のいずれかを満たすと、Job コントローラーは Job に `FailureTarget` 条件または `SuccessCriteriaMet` 条件を追加し、Pod の終了を開始させます。
(2) `terminationGracePeriodSeconds` などの要因により、Job コントローラーが `FailureTarget` 条件または `SuccessCriteriaMet` 条件を追加した時点から、Job のすべての Pod が終了して Job コントローラーが最終条件(`Failed` または `Complete`)を追加する時点までの時間が長くなることがあります。
(3) `FailureTarget` 条件または `SuccessCriteriaMet` 条件を使えば、コントローラーが最終条件を追加するのを待たなくても、Job が失敗したか成功したかを判定できます。
(4) たとえば、失敗した Job を置き換える代替 Job をいつ作成するかを決めたい場合があるでしょう。`FailureTarget` 条件が現れた時点で失敗した Job を置き換えると、代替 Job はより早く実行されますが、失敗した Job と代替 Job の Pod が同時に実行され、余分な計算リソースを使うことになる可能性があります。
(5) あるいは、クラスターのリソース容量が限られている場合は、Job に `Failed` 条件が現れるまで待つこともできます。この場合、代替 Job は遅れますが、失敗した Pod がすべて削除されるまで待つことでリソースを確実に節約できます。
### 完了した Job を自動的にクリーンアップする
(6) 完了した Job は、通常、システム内でもう必要ありません。それらをシステムに残しておくと、API サーバーに負荷がかかります。Job が CronJob などの上位レベルのコントローラーによって直接管理されている場合、指定された容量ベースのクリーンアップポリシーに基づいて、CronJob が Job をクリーンアップできます。

---- 用語集 ----
  - trigger（段落 1）：(処理・動作を)引き起こす、開始させる
  - criteria（段落 1）：基準、条件
  - Factors（段落 2）：要因、要素
  - terminal（段落 2）：最終的な、終了状態の
  - evaluate（段落 3）：評価する、判定する
  - replacement（段落 4）：代わりとなるもの、置き換え用の
  - result in（段落 4）：(結果として)〜を引き起こす、〜につながる
  - compute resources（段落 4）：計算リソース(CPUやメモリなど)
  - Alternatively（段落 5）：あるいは、別の方法として
  - capacity（段落 5）：容量、処理能力
  - ensure（段落 5）：確実にする、保証する
  - conserve（段落 5）：節約する、温存する
  - put pressure on（段落 6）：〜に負荷をかける、圧力をかける
  - cleaned up（段落 6）：片付けられる、削除される
  - based on（段落 6）：〜に基づいて


========== 問題 3426：When should you use a liveness probe?（Hard・317 語）==========

Q1（detail）正解 C（検証モデル C）
  設問の和訳：段落 1 によると、どのような場合にliveness probeは必要ないかもしれませんか。
  設問：According to paragraph 1, in which situation might you not need a liveness probe?
  A. The Pod's restartPolicy is set to Always, so failed probes can never cause a restart.
     PodのrestartPolicyがAlwaysに設定されているため、probeの失敗で再起動が起きることは決してない。
  B. The container already exposes a low-cost HTTP endpoint that a readiness probe checks regularly.
     コンテナがすでに低コストのHTTPエンドポイントを公開しており、readiness probeが定期的にそれを確認している。
  C. The container's process terminates itself when a problem occurs, and the kubelet handles the restart.
     コンテナのプロセスが問題発生時に自ら終了し、kubeletが再起動を処理する。
  D. The app loads large data during startup, so a startup probe replaces every other probe.
     アプリが起動時に大量のデータを読み込むため、startup probeがほかのすべてのprobeの代わりになる。
  根拠：段落 1「If the process in your container is able to crash on its own whenever it encounters an issue or becomes unhealthy」
  解説：段落 1 によれば、コンテナのプロセスが問題に遭遇したときに自らクラッシュできるなら、liveness probeは必ずしも必要ではなく、kubeletがPodの `restartPolicy` に従って適切に対応します。「readiness probeがすでに確認している」「restartPolicyがAlwaysだから再起動されない」「startup probeがすべてを置き換える」といった内容は段落 1 に書かれておらず、特に restartPolicy については本文と逆です。

Q2（vocabulary）正解 D（検証モデル D）
  設問の和訳：段落 3 の「hard killed」に最も近い意味はどれですか。
  設問：The phrase "hard killed" in paragraph 3 is closest in meaning to ...
  A. automatically scaled
  B. gracefully drained
  C. silently ignored
  D. forcibly terminated
  根拠：段落 3「This ensures that the pod is observed as not-ready for some period of time before it is hard killed.」
  解説：「hard killed」は、Podが一定期間not-readyとして観察された後に、強制的に終了させられることを指します。liveness probeの失敗でコンテナが「killed and restarted」されるという段落 2 の内容とも合っています。「gracefully drained」「silently ignored」「automatically scaled」は、この文脈の意味に合いません。

Q3（detail）正解 C（検証モデル C）
  設問の和訳：段落 4 によると、specにreadiness probeを持つPodはどうなりますか。
  設問：According to paragraph 4, what happens to a Pod that has a readiness probe in its spec?
  A. It receives traffic only from back-end services until its probe is removed.
     probeが削除されるまで、バックエンドサービスからのトラフィックだけを受け取る。
  B. It is killed and restarted repeatedly until its readiness check returns an error.
     readiness checkがエラーを返すまで、繰り返し強制終了され再起動される。
  C. It gets no requests until its readiness check begins passing.
     readiness checkが成功し始めるまで、リクエストを受け取らない。
  D. It receives traffic immediately but is restarted whenever its readiness check fails.
     すぐにトラフィックを受け取るが、readiness checkが失敗するたびに再起動される。
  根拠：段落 4「the Pod will start without receiving any traffic and only start receiving traffic after the probe starts succeeding」
  解説：段落 4 では、specにreadiness probeがあると、Podはトラフィックを受けない状態で起動し、probeが成功し始めてからトラフィックを受け取り始めると述べています。「すぐにトラフィックを受け取る」という選択肢は本文と逆です。再起動はliveness probeの役割であり、バックエンドサービスからだけトラフィックを受けるという記述もありません。

Q4（purpose）正解 A（検証モデル A）
  設問の和訳：段落 6 で、バックエンドサービスも確認するreadiness probeについて述べているのはなぜですか。
  設問：Why does the author describe a readiness probe that also checks back-end services in paragraph 6?
  A. To show how to keep requests away from Pods whose required dependencies are unavailable.
     必要な依存先が利用できないPodにリクエストが届かないようにする方法を示すため。
  B. To show how to make the liveness probe check every required back-end service.
     liveness probeに、必要なすべてのバックエンドサービスを確認させる方法を示すため。
  C. To show how to reduce the cost of the HTTP endpoint used by probes.
     probeが使うHTTPエンドポイントのコストを減らす方法を示すため。
  D. To show how to restart Pods automatically whenever a back-end service crashes unexpectedly.
     バックエンドサービスが予期せずクラッシュするたびにPodを自動的に再起動する方法を示すため。
  根拠：段落 6「This helps you avoid directing traffic to Pods that can only respond with error messages.」
  解説：段落 6 では、livenessはアプリ自身の健全性だけを見て、readinessは必要なバックエンドサービスが使えるかも確認すると説明し、その目的はエラーしか返せないPodにトラフィックを向けないことだと述べています。バックエンドのクラッシュで再起動する話や、livenessが依存先を確認する話は書かれていません(依存先を確認するのはreadinessです)。エンドポイントのコスト削減は段落 3 の話です。

---- 本文の和訳 ----
### liveness probeはどのような場合に使うべきか
(1) コンテナ内のプロセスが、問題に遭遇したり異常な状態になったりしたときに自らクラッシュできるのであれば、liveness probeは必ずしも必要ありません。kubeletがPodの `restartPolicy` に従って、自動的に適切な対応を行います。
(2) probeが失敗したときにコンテナを強制終了して再起動したい場合は、liveness probeを指定し、`restartPolicy` に `Always` または `OnFailure` を指定してください。
(3) liveness probeでよく使われるパターンは、readiness probeと同じ低コストのHTTPエンドポイントを使いつつ、より高い `failureThreshold` を設定することです。これにより、Podが強制終了される前に、一定期間not-readyの状態として観察されるようになります。
### readiness probeはどのような場合に使うべきか
(4) probeが成功したときにのみPodへのトラフィック送信を開始したい場合は、readiness probeを指定してください。readiness probeはliveness probeと同じものでもかまいませんが、specにreadiness probeが存在するということは、Podがトラフィックを一切受けない状態で起動し、probeが成功し始めてからはじめてトラフィックを受け始めることを意味します。
(5) liveness probeとは別の、readiness専用のエンドポイントを確認するようにすれば、readiness probeを使って、コンテナがメンテナンスのために自分自身を停止させることもできます。
(6) アプリがバックエンドサービスに強く依存している場合は、liveness probeとreadiness probeの両方を実装できます。liveness probeはアプリ自体が正常なときに成功しますが、readiness probeはそれに加えて、必要な各バックエンドサービスが利用可能かどうかも確認します。これにより、エラーメッセージしか返せないPodにトラフィックを向けてしまうことを避けられます。
(7) 起動中に大量のデータ、設定ファイル、マイグレーションの読み込みなどの処理が必要なコンテナには、startup probeの利用を検討してください。ただし、失敗したアプリと、まだ起動データを処理中のアプリとの違いを検出したい場合は、readiness probeのほうが適しているかもしれません。

---- 用語集 ----
  - encounters（段落 1）：(問題など)に遭遇する
  - unhealthy（段落 1）：正常に動作していない、異常な状態の
  - not necessarily（段落 1）：必ずしも〜ではない
  - liveness probe（段落 1）：コンテナが生きているかを確認するプローブ(ライブネスプローブ)
  - in accordance with（段落 1）：〜に従って、〜に沿って
  - endpoint（段落 3）：エンドポイント(リクエストを受け付けるURLなどの接点)
  - hard killed（段落 3）：強制的に終了させられる
  - traffic（段落 4）：トラフィック(サービスに届くリクエストの流れ)
  - spec（段落 4）：仕様(マニフェストのspec部分)
  - dependency（段落 6）：依存関係、依存先
  - additionally（段落 6）：さらに、それに加えて
  - work on（段落 7）：〜の処理に取り組む、〜を処理する
  - migrations（段落 7）：マイグレーション(データベースなどの移行作業)
  - startup probe（段落 7）：起動完了を確認するプローブ(スタートアッププローブ)


========== 問題 3125：Isolation（Hard・367 語）==========

Q1（main_idea）正解 D（検証モデル D）
  設問の和訳：このセクションの主旨は何ですか。
  設問：What is the main point of this section?
  A. Hard multi-tenancy is always better than soft multi-tenancy because it gives tenants stronger security guarantees.
     ハードマルチテナンシーは、テナントにより強力なセキュリティ保証を与えるため、常にソフトマルチテナンシーより優れている。
  B. Kubernetes provides one built-in isolation method that suits every multi-tenant cluster regardless of requirements.
     Kubernetesには、要件に関係なくあらゆるマルチテナントクラスターに合う組み込みの分離方法が1つだけ用意されている。
  C. Dedicated clusters for each tenant are the recommended default because shared clusters cannot be made secure.
     共有クラスターは安全にできないため、テナントごとの専用クラスターが推奨されるデフォルトである。
  D. Multi-tenant isolation in Kubernetes has several approaches, each with tradeoffs to weigh against requirements.
     Kubernetesのマルチテナント分離にはいくつかの方法があり、それぞれに要件と比較検討すべきトレードオフがある。
  根拠：段落 1「There are several ways to design and build multi-tenant solutions with Kubernetes.」
  解説：段落 1 で、マルチテナントを実現する方法は複数あり、それぞれ分離レベル・実装の手間・運用の複雑さ・コストに関するトレードオフがあると述べられています。全体としても、要件に応じて技法を選ぶという内容です。「1つだけの組み込み方法」は本文に反しています。「ハードが常に優れている」は、段落 4 で hard/soft は単純な二分ではなく幅広い spectrum だとされており、また段落 5 でもコストと複雑さを比較すべきとあるため誤りです。「専用クラスターがデフォルトで推奨」は、段落 5 では極端なケースでの選択肢として挙げられているだけで、段落 6 では共有クラスターが主題だとされています。

Q2（detail）正解 C（検証モデル C）
  設問の和訳：段落 3 によると、「hard」マルチテナンシーではなぜデータプレーンに特に注意が必要になることが多いのですか。
  設問：According to paragraph 3, why does "hard" multi-tenancy often require extra attention to the data plane?
  A. Control planes usually run tenant workloads directly, so hard multi-tenancy needs extra control-plane focus.
     コントロールプレーンは通常テナントのワークロードを直接実行するため、ハードマルチテナンシーではコントロールプレーンに特に注意が必要になる。
  B. Data planes are shared by all tenants by default, so hard multi-tenancy makes control-plane isolation unnecessary.
     データプレーンはデフォルトですべてのテナントに共有されるため、ハードマルチテナンシーではコントロールプレーンの分離は不要になる。
  C. Data planes usually give attackers more to target, so hard multi-tenancy needs extra data-plane focus.
     データプレーンは通常、攻撃者に狙われやすい箇所が多いため、ハードマルチテナンシーではデータプレーンに特に注意が必要になる。
  D. Worker nodes cannot be isolated at all, so hard multi-tenancy requires a separate dedicated cluster.
     ワーカーノードはまったく分離できないため、ハードマルチテナンシーでは別の専用クラスターが必要になる。
  根拠：段落 3「Since data planes typically have much larger attack surfaces」
  解説：段落 3 によると、データプレーンは通常、攻撃対象領域がはるかに大きいため、ハードマルチテナンシーではデータプレーンの分離に特に注意が必要です。ワークロードを実行するのはコントロールプレーンではなくデータプレーン(ワーカーノード)です(段落 2)。また、コントロールプレーンの分離も依然として重要だと書かれているため「不要になる」は誤りです。ワーカーノードが分離できないという記述もありません。

Q3（vocabulary）正解 B（検証モデル B）
  設問の和訳：段落 5 の「forgo」に最も近い意味はどれですか。
  設問：The word "forgo" in paragraph 5 is closest in meaning to ...
  A. put off
  B. do without
  C. keep track of
  D. make use of
  根拠：段落 5「it may be easier or necessary to forgo any cluster-level sharing at all」
  解説：「forgo any cluster-level sharing at all」は、クラスターレベルの共有を一切行わず、テナントごとに専用のクラスターを割り当てるという文脈です。つまり共有を「なしで済ませる」という意味で、「do without」が最も近いです。「put off」(先に延ばす)は共有をやめるのではなく後回しにする意味で、「keep track of」(把握し続ける)・「make use of」(利用する)は共有を続ける向きの意味なので、文脈に合いません。

Q4（inference）正解 D（検証モデル D）
  設問の和訳：段落 4 から、「hard」と「soft」というマルチテナンシーの用語について何が推測できますか。
  設問：What can be inferred from paragraph 4 about the terms "hard" and "soft" multi-tenancy?
  A. Kubernetes officially certifies each setup as either "hard" or "soft" after a formal security audit of the cluster.
     Kubernetesは、クラスターの正式なセキュリティ監査の後に、各構成を「hard」か「soft」のどちらかとして公式に認定する。
  B. The terms "hard" and "soft" are a reliable way to compare the security levels of different organizations.
     「hard」と「soft」という用語は、異なる組織のセキュリティレベルを比較するための信頼できる方法である。
  C. Organizations that choose "soft" multi-tenancy never need to consider any data-plane isolation techniques at all.
     「soft」マルチテナンシーを選ぶ組織は、データプレーンの分離技法をまったく考慮する必要がない。
  D. Two organizations might both say they use "hard" multi-tenancy while applying quite different isolation techniques.
     2つの組織が、どちらも「hard」マルチテナンシーを使っていると言いながら、かなり異なる分離技法を適用していることがありうる。
  根拠：段落 4「there is no single definition that will apply to all users」
  解説：段落 4 では、「hard」「soft」には全ユーザーに当てはまる単一の定義がなく、要件に基づいて多様な技法で異なる種類の分離を実現する広い spectrum だと述べられています。ここから、同じ「hard」という呼び方でも組織によって実際の技法が異なりうると推測できます。公式認定の話は本文になく、用語が混乱を招くと述べているため「信頼できる比較方法」とも矛盾します。「soft」ならデータプレーン分離が不要とも書かれていません。

---- 本文の和訳 ----
### 分離(Isolation)
(1) Kubernetesでマルチテナントのソリューションを設計・構築する方法はいくつかあります。それぞれの方法には独自のトレードオフがあり、分離レベル、実装の手間、運用の複雑さ、サービスのコストに影響します。
(2) Kubernetesクラスターは、Kubernetesのソフトウェアを実行するコントロールプレーンと、テナントのワークロードがPodとして実行されるワーカーノードから成るデータプレーンで構成されています。テナントの分離は、組織の要件に応じて、コントロールプレーンとデータプレーンの両方に適用できます。
(3) 提供される分離のレベルは、強い分離を意味する「hard」マルチテナンシーと、弱い分離を意味する「soft」マルチテナンシーといった用語で説明されることがあります。特に「hard」マルチテナンシーは、セキュリティやリソース共有の観点で、テナント同士が互いを信頼しないケース(例:データの持ち出しやDoSといった攻撃への対策)を指して使われることがよくあります。データプレーンは通常、攻撃対象領域がはるかに大きいため、「hard」マルチテナンシーではデータプレーンの分離に特に注意が必要になることが多いですが、コントロールプレーンの分離も依然として重要です。
(4) しかし、「hard」と「soft」という用語は、すべてのユーザーに当てはまる単一の定義がないため、混乱を招くことがよくあります。むしろ、「hard」か「soft」かという度合いは、幅広い連続的なものとして捉えるのが適切であり、要件に応じて、クラスター内で異なる種類の分離を維持するためにさまざまな技法を使うことができます。
(5) より極端なケースでは、クラスターレベルの共有を一切やめて各テナントに専用クラスターを割り当てる方が簡単、あるいは必要になることがあります。VMが十分なセキュリティ境界とは見なされない場合には、専用のハードウェア上で動かすことさえあるかもしれません。これはマネージドKubernetesクラスターの方が簡単な場合があります。クラスターの作成と運用にかかる負担を、少なくともある程度クラウドプロバイダーが引き受けてくれるからです。テナント分離を強化する利点は、複数のクラスターを管理するコストや複雑さと比較して評価する必要があります。Multi-cluster SIGは、こうしたユースケースへの対応を担当しています。
(6) このページの残りでは、共有Kubernetesクラスターで使われる分離技法に焦点を当てます。ただし、専用クラスターを検討している場合でも、これらの推奨事項を確認しておく価値はあります。将来、ニーズや能力が変わったときに、共有クラスターへ柔軟に移行できるようになるからです。

---- 用語集 ----
  - multi-tenant（段落 1）：マルチテナントの(複数の利用者・組織が同じ基盤を共有する)
  - comes with（段落 1）：〜を伴う、〜が付いてくる
  - tradeoffs（段落 1）：トレードオフ(何かを得るために別の何かを犠牲にする関係)
  - consists of（段落 2）：〜から成り立っている
  - control plane（段落 2）：コントロールプレーン(クラスターを管理・制御する部分)
  - data plane（段落 2）：データプレーン(ワーカーノードなど、実際にワークロードが動く部分)
  - workloads（段落 2）：ワークロード(クラスター上で実行される処理やアプリケーション)
  - implies（段落 3）：〜を意味する、暗に示す
  - guarding against（段落 3）：〜を防ぐ、〜に備えて守る
  - data exfiltration（段落 3）：データの不正な持ち出し・流出
  - attack surfaces（段落 3）：攻撃対象領域(攻撃を受けうる範囲)
  - apply to（段落 4）：〜に当てはまる
  - spectrum（段落 4）：連続的な幅、段階的な範囲
  - forgo（段落 5）：〜なしで済ませる、〜を諦める
  - dedicated（段落 5）：専用の
  - overhead（段落 5）：管理や運用にかかる余分な手間・負担
  - taken on（段落 5）：(責任や仕事を)引き受ける
  - remainder（段落 6）：残り、残りの部分
  - focuses on（段落 6）：〜に焦点を当てる
  - shift to（段落 6）：〜に移行する


========== 問題 3401：Pods and fault recovery（Hard・213 語）==========

Q1（detail）正解 C（検証モデル C）
  設問の和訳：段落 2 によると、クラスタが回復できない形でPodが失敗した場合、Kubernetesは何をしますか。
  設問：According to paragraph 2, what does Kubernetes do when a Pod fails in a way the cluster cannot recover from?
  A. It pauses the failed Pod and waits for an administrator to fix the cluster.
     失敗したPodを一時停止し、管理者がクラスタを修正するのを待つ。
  B. It moves the failed Pod to another node and then restarts its containers.
     失敗したPodを別のノードに移動し、そのコンテナを再起動する。
  C. It removes the failed Pod and leaves recovery to other components.
     失敗したPodを削除し、復旧は他のコンポーネントに任せる。
  D. It keeps retrying to repair the failed Pod until the cluster recovers it.
     クラスタが復旧させるまで、失敗したPodの修復を再試行し続ける。
  根拠：段落 2「Pods can however fail in a way that the cluster cannot recover from, and in that case Kubernetes does not attempt to heal the Pod further; instead, Kubernetes deletes the Pod and relies on other components to provide automatic healing.」
  解説：段落 2 によると、クラスタが回復できない形でPodが失敗した場合、Kubernetesはそれ以上Podを修復しようとせず、Podを削除して自動修復は他のコンポーネントに任せます。再試行し続けるという選択肢は「それ以上修復しようとしない」と矛盾します。別ノードへの移動は段落 5 で、Podは再スケジュールされないと述べられており誤りです。管理者を待つという記述は本文にありません。

Q2（main_idea）正解 D（検証モデル D）
  設問の和訳：Podの置き換えについて、段落 5 と段落 6 の主な主張は何ですか。
  設問：What is the main point of paragraphs 5 and 6 about replacing a Pod?
  A. A Pod is moved to a different node with the same UID once its original node fails.
     元のノードが故障すると、Podは同じUIDのまま別のノードに移される。
  B. A Pod is copied to a different node, and the original Pod keeps running there too.
     Podは別のノードにコピーされ、元のPodもそこで動き続ける。
  C. A Pod is rescheduled to the same node by a controller with a new UID after deletion.
     削除後、コントローラーが新しいUIDでPodを同じノードに再スケジュールする。
  D. A Pod is never moved to another node; a near-identical new Pod can take its place.
     Podが別のノードに移されることはなく、ほぼ同一の新しいPodがその代わりになり得る。
  根拠：段落 5「A given Pod (as defined by a UID) is never "rescheduled" to a different node; instead, that Pod can be replaced by a new, near-identical Pod.」
  解説：段落 5 は、UIDで定義される特定のPodは別のノードに「再スケジュール」されることはなく、代わりにほぼ同一の新しいPodに置き換えられると述べています。同じUIDで移動するという選択肢はこれに反します。段落 6 は、置き換え後のPodが同じノードに配置される保証はないとしており、同じノードに再スケジュールされるという選択肢も誤りです。元のPodが動き続けるという記述は本文にありません。

Q3（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 4 の「disposable」に最も近い意味はどれですか。
  設問：The word "disposable" in paragraph 4 is closest in meaning to ...
  A. complicated
  B. expensive
  C. temporary
  D. permanent
  根拠：段落 4「Kubernetes uses a higher-level abstraction, called a controller, that handles the work of managing the relatively disposable Pod instances.」
  解説：「disposable」は「使い捨ての」という意味で、ここでは「temporary(一時的な)」が最も近いです。Podは削除され置き換えられる前提のインスタンスであるため、「permanent(永続的)」は逆の意味です。「expensive」や「complicated」は文脈に合いません。

---- 本文の和訳 ----
### Podと障害からの回復
(1) Pod内のコンテナの1つが失敗した場合、Kubernetesはその特定のコンテナを再起動しようとすることがあります。詳しくは「How Pods handle problems with containers」を参照してください。
(2) ただし、Podはクラスタが回復できない形で失敗することもあります。その場合、KubernetesはそのPodをそれ以上修復しようとはせず、代わりにPodを削除し、自動修復を提供する他のコンポーネントに任せます。
(3) Podがノードにスケジュールされた後でそのノードが故障した場合、そのPodは異常と見なされ、Kubernetesは最終的にそのPodを削除します。Podは、リソース不足やノードのメンテナンスによる退避(eviction)を乗り切ることはできません。
(4) Kubernetesは、コントローラーと呼ばれるより高レベルの抽象化を使い、比較的使い捨てのPodインスタンスを管理する作業を処理します。
(5) (UIDで定義される)特定のPodが別のノードに「再スケジュール」されることはありません。代わりに、そのPodはほぼ同一の新しいPodに置き換えられることがあります。置き換え用のPodを作成する場合、(`.metadata.name` のように)古いPodと同じ名前を持たせることもできますが、`.metadata.uid` は古いPodとは異なります。
(6) Kubernetesは、既存のPodの置き換え用Podが、置き換えられる古いPodと同じノードにスケジュールされることを保証しません。

---- 用語集 ----
  - restart（段落 1）：再起動する
  - recover from（段落 2）：(障害など)から回復する
  - heal（段落 2）：(障害から)自己修復する
  - instead（段落 2）：その代わりに
  - relies on（段落 2）：〜に頼る、依存する
  - scheduled to（段落 3）：(ノードに)割り当てられる
  - unhealthy（段落 3）：正常でない、異常な
  - eventually（段落 3）：最終的に、やがて
  - eviction（段落 3）：(Podの)退避、追い出し
  - due to（段落 3）：〜が原因で
  - abstraction（段落 4）：抽象化(された仕組み)
  - disposable（段落 4）：使い捨ての
  - replaced by（段落 5）：〜に置き換えられる
  - near-identical（段落 5）：ほぼ同一の
  - guarantee（段落 6）：保証する


========== 問題 2773：The dependency chain（Normal・222 語）==========

Q1（main_idea）正解 A（検証モデル A）
  設問の和訳：段落 1 と 2 の主旨は何ですか。
  設問：What is the main point of paragraphs 1 and 2?
  A. The origin of a Compose file matters less than whether its author is trustworthy.
     Composeファイルの出どころよりも、その作成者が信頼できるかどうかのほうが重要である。
  B. Compose files from Git repositories run with fewer privileges than local files.
     GitリポジトリからのComposeファイルは、ローカルファイルより少ない権限で実行される。
  C. The location of a Compose file decides how much control it has over containers.
     Composeファイルの保存場所によって、コンテナに対して持つ制御の度合いが決まる。
  D. Compose files stored in OCI registries are checked more strictly than local files.
     OCIレジストリに保存されたComposeファイルは、ローカルファイルより厳しく検査される。
  根拠：段落 2「The security boundary is not where the file comes from but whether you trust the author.」
  解説：段落 2 に、セキュリティ上の境界線はファイルの出どころではなく作成者を信頼するかどうかだとあります。OCIレジストリのファイルがより厳しく検査されるという記述や、Gitからのファイルの権限が少ないという記述はなく、保存場所が制御の度合いを決めるというのも本文と逆です。

Q2（detail）正解 B（検証モデル B）
  設問の和訳：段落 5 によると、トップレベルのファイルだけを調べることが危険なのはなぜですか。
  設問：According to paragraph 5, why is inspecting only the top-level file risky?
  A. A nested dependency always has fewer capabilities than the file that includes it.
     入れ子の依存関係は、それを含むファイルより常に少ない機能しか持たない。
  B. A nested dependency can add risky settings that do not appear in the top-level file.
     入れ子の依存関係は、トップレベルのファイルには現れない危険な設定を追加することがある。
  C. A nested dependency is blocked by Compose until the user approves each change.
     入れ子の依存関係は、ユーザーが変更ごとに承認するまでComposeによってブロックされる。
  D. A nested dependency is ignored when the top-level file is marked as safe.
     トップレベルのファイルが安全と記されていれば、入れ子の依存関係は無視される。
  根拠：段落 5「Risky settings can be introduced by a nested dependency that you never see unless you inspect the fully resolved output.」
  解説：段落 5 に、危険な設定は入れ子の依存関係によって持ち込まれ、完全に展開された出力を調べない限り見えないとあります。各レベルは同じ機能を持つので「常に少ない機能」は誤りです。また、トップレベルが安全に見えても入れ子の内容は無視されず、承認までブロックされるという記述もありません。

Q3（vocabulary）正解 B（検証モデル B）
  設問の和訳：段落 4 の「imports」に最も近い意味はどれですか。
  設問：The word "imports" in paragraph 4 is closest in meaning to ...
  A. checks
  B. brings in
  C. sends out
  D. replaces
  根拠：段落 4「The `include` directive imports entire Compose files, while `extends` inherits configuration from a specific service in another file.」
  解説：「imports」はここでは、`include` が別の Compose ファイル全体を自分の構成に「取り込む」という意味で、「brings in」が最も近いです。「checks」(確かめる)は取り込む動作を表さず、「sends out」(送り出す)は向きが逆で、「replaces」(置き換える)は元の構成を残さない意味になり、どれも文脈に合いません。

---- 本文の和訳 ----
(1) Docker Compose は、すべての Compose ファイルを信頼された入力として扱います。Compose ファイルが昇格された権限やホストのファイルシステムへのアクセス、その他の設定を要求した場合、Compose はそれを書かれたとおりに適用します。これは、`docker run` に直接フラグを渡すのと同じ動作です。
(2) つまり、ローカルのファイルシステム、Git リポジトリ、OCI レジストリのいずれにあるかにかかわらず、実行する Compose ファイルは、コンテナがホストとどのようにやり取りするかを完全に制御できます。セキュリティ上の境界線は、ファイルの出どころではなく、作成者を信頼するかどうかです。
(3) 信頼を評価するとは、次のことを問うことです。このファイルの作成者は誰か。最後にレビューしてから変更されていないか。要求されているすべての権限を理解しているか。
### 依存関係のチェーン
(4) Compose アプリケーションは、複数のソースから組み立てられることがあります。`include` ディレクティブは Compose ファイル全体をインポートし、`extends` は別のファイルの特定のサービスから設定を継承します。どちらもリモート参照をサポートしており、連鎖させることができます。
(5) 各レベルは同じ機能を持っています。自分が確認するトップレベルのファイルは安全に見えても、入れ子になった `include` や `extends` が、昇格された権限、ホストのバインドマウント、信頼できないイメージを持つサービスを持ち込むことがあります。これらの依存関係は、独立して変更されることもあります。入れ子の依存関係によって持ち込まれた危険な設定は、完全に解決された出力を調べない限り見えません。
(6) Compose は、設定がリモートソースを参照している場合に警告します。チェーン内のすべての参照を理解しないまま、この警告を受け入れてはいけません。

---- 用語集 ----
  - trusted input（段落 1）：信頼された入力(信頼できるものとして扱われるデータ)
  - elevated privileges（段落 1）：昇格された権限、特権
  - as written（段落 1）：書かれたとおりに
  - full control（段落 2）：完全な制御権
  - security boundary（段落 2）：セキュリティ上の境界線
  - Evaluating（段落 3）：評価する、見極める
  - authored（段落 3）：(文書などを)作成する
  - assembled from（段落 4）：~から組み立てられる
  - imports（段落 4）：(別のファイルなどを)取り込む、読み込む
  - inherits（段落 4）：継承する
  - chained（段落 4）：連鎖させる、つなげる
  - nested（段落 5）：入れ子になった
  - introduces（段落 5）：持ち込む、導入する
  - independently（段落 5）：他とは無関係に、独立して
  - fully resolved（段落 5）：完全に解決・展開された
  - references（段落 6）：参照する、言及する


========== 問題 2819：Prevent Docker from manipulating firewall rules（Hard・270 語）==========

Q1（detail）正解 C（検証モデル C）
  設問の和訳：本文によると、Docker と ufw が衝突するのはなぜですか。
  設問：Why does Docker conflict with ufw, according to the passage?
  A. Docker's firewall rules override ufw settings only when the container uses the host network
     Docker のファイアウォールルールは、コンテナがホストネットワークを使う場合にのみ、ufw の設定を上書きする
  B. Docker's firewall rules merge with ufw settings because both tools share the same rule table
     Docker のファイアウォールルールは、両方のツールが同じルールテーブルを共有するため、ufw の設定と統合される
  C. Docker's firewall rules bypass ufw settings because packets are handled before ufw's chains
     Docker のファイアウォールルールは、パケットが ufw のチェーンより前に処理されるため、ufw の設定を回避する
  D. Docker's firewall rules replace ufw settings because Docker deletes ufw's chains at startup
     Docker のファイアウォールルールは、Docker が起動時に ufw のチェーンを削除するため、ufw の設定を置き換える
  根拠：段落 8「Docker routes container traffic in the `nat` table, which means that packets are diverted before it reaches the `INPUT` and `OUTPUT` chains that ufw uses.」
  解説：段落 8 によると、Docker はコンテナのトラフィックを `nat` テーブルで処理するため、ufw が使う `INPUT` や `OUTPUT` チェーンに届く前にパケットが迂回されます。その結果 ufw の設定は事実上無視されます。チェーンを削除する、同じテーブルを共有して統合される、ホストネットワーク使用時だけ上書きする、といった記述は本文にありません。

Q2（inference）正解 C（検証モデル C）
  設問の和訳：Docker のファイアウォール機能を無効にし、代替ルールも追加しなかった場合、どのような結果になると考えられますか。
  設問：What is the likely result of disabling Docker's firewalling without adding replacement rules?
  A. It forces Docker to use nftables rules instead, so the local network loses access to containers
     Docker が代わりに nftables ルールを使うようになり、ローカルネットワークからコンテナにアクセスできなくなる
  B. It lets containers reach the internet, but blocks every port from hosts on the local network
     コンテナはインターネットに到達できるが、ローカルネットワークのホストからはすべてのポートがブロックされる
  C. It makes bridge containers unable to reach the internet, and their ports open to the local network
     ブリッジネットワークのコンテナはインターネットに到達できなくなり、ポートはローカルネットワークに公開される
  D. It prevents all firewall rules from being created, so the container ports stay closed
     ファイアウォールルールがまったく作られなくなり、コンテナのポートは閉じたままになる
  根拠：段落 2「containers in bridge networks will not be able to access internet hosts by masquerading, but all of their ports will be accessible to hosts on the local network.」
  解説：段落 2 では、Docker のファイアウォールを無効にして代替ルールもない場合、ブリッジネットワーク内のコンテナはマスカレードによるインターネットアクセスができなくなり、一方で全ポートがローカルネットワークのホストからアクセス可能になると述べています。インターネットに出られるとする選択肢や、ポートが閉じるとする選択肢は本文と逆です。nftables に切り替わるという記述もありません。

Q3（vocabulary）正解 A（検証モデル A）
  設問の和訳：段落 3 の「extremely involved」に最も近い意味はどれですか。
  設問：The phrase "extremely involved" in paragraph 3 is closest in meaning to ...
  A. very complicated
  B. very dangerous
  C. completely optional
  D. fully automatic
  根拠：段落 3「It is not possible to completely prevent Docker from creating firewall rules, and creating rules after-the-fact is extremely involved and beyond the scope of these instructions.」
  解説：「extremely involved」は「非常に込み入った、手間のかかる」という意味で、「very complicated」が最も近いです。後に「beyond the scope of these instructions」(この説明の範囲を超える)と続き、後からルールを作るのは複雑なので扱わない、という流れです。「very dangerous」(とても危ない)は手間ではなく危険の話で、「completely optional」(まったく任意の)・「fully automatic」(全自動の)は、手間がかかるという意味と合いません。

---- 本文の和訳 ----
### Docker によるファイアウォールルールの操作を防ぐ
(1) デーモン設定で `iptables` または `ip6tables` キーを `false` に設定すると、Docker が `iptables` や `nftables` のルールの大部分を作成するのを防げます。ただし、このオプションはほとんどのユーザーには適しておらず、Docker Engine のコンテナネットワークを壊す可能性が高いです。
(2) たとえば、Docker のファイアウォール機能を無効にし、代わりのルールもない場合、ブリッジネットワーク内のコンテナはマスカレードによってインターネット上のホストにアクセスできなくなりますが、それらのポートはすべてローカルネットワーク上のホストからアクセス可能になります。
(3) Docker によるファイアウォールルールの作成を完全に防ぐことはできません。また、後からルールを作成するのは非常に手間がかかり、この手順の範囲を超えています。
### firewalld との統合
(4) `iptables` または `ip6tables` オプションを `true` に設定して Docker を実行していて、システムで firewalld が有効になっている場合、Docker は通常の iptables や nftables のルールに加えて、ターゲットを `ACCEPT` とする `docker` という名前の `firewalld` ゾーンを作成します。
(5) Docker が作成するすべてのブリッジネットワークインターフェース(たとえば `docker0`)は、`docker` ゾーンに挿入されます。
(6) Docker は `docker-forwarding` というフォワーディングポリシーも作成します。これは `ANY` ゾーンから `docker` ゾーンへの転送を許可します。
### Docker と ufw
(7) Uncomplicated Firewall(ufw)は Ubuntu に標準で付属するフロントエンドで、ファイアウォールルールを管理できます。Docker と ufw はファイアウォールルールの使い方が異なるため、互いに互換性がありません。
(8) Docker を使ってコンテナのポートを公開すると、そのコンテナとの間のトラフィックは、ufw のファイアウォール設定を通過する前に迂回されます。Docker はコンテナのトラフィックを `nat` テーブルで処理するため、パケットは ufw が使う `INPUT` および `OUTPUT` チェーンに到達する前に迂回されます。パケットはファイアウォールルールが適用される前にルーティングされるので、事実上、ファイアウォール設定は無視されます。

---- 用語集 ----
  - daemon（段落 1）：デーモン(バックグラウンドで常駐して動くプロセス)
  - appropriate（段落 1）：適切な、ふさわしい
  - break（段落 1）：(正常に動作しなくなるよう)壊す
  - masquerading（段落 2）：マスカレード(送信元アドレスを変換して外部と通信させる NAT の一種)
  - accessible（段落 2）：アクセスできる、到達可能な
  - after-the-fact（段落 3）：後から、事後に
  - involved（段落 3）：複雑で手間のかかる
  - beyond the scope of（段落 3）：~の範囲外である
  - in addition to（段落 4）：~に加えて
  - forwarding（段落 6）：(パケットの)転送
  - frontend（段落 7）：フロントエンド(裏側の仕組みを操作するための窓口となるツール)
  - ships with（段落 7）：~に標準で付属している
  - incompatible（段落 7）：互換性のない、両立しない
  - diverted（段落 8）：(本来の経路から)迂回させられる、逸らされる
  - effectively（段落 8）：事実上、結果として


========== 問題 2761：Updating containers on the network（Easy・236 語）==========

Q1（detail）正解 C（検証モデル C）
  設問の和訳：本文によると、`docker compose up` でサービスが更新されたとき、新しいコンテナはどうなりますか。
  設問：According to the passage, what happens to a service's new container after `docker compose up` updates it?
  A. The new container gets both a different name and a different IP address.
     新しいコンテナは異なる名前と異なるIPアドレスの両方になる。
  B. The new container keeps the same IP address but gets a different name.
     新しいコンテナは同じIPアドレスを保つが、異なる名前になる。
  C. The new container keeps the same name but gets a different IP address.
     新しいコンテナは同じ名前を保つが、異なるIPアドレスになる。
  D. The new container keeps the same name and IP address, and connections stay open.
     新しいコンテナは同じ名前とIPアドレスを保ち、接続は開いたままになる。
  根拠：段落 1「the old container is removed and the new one joins the network under a different IP address but the same name」
  解説：段落 1 によると、古いコンテナは削除され、新しいコンテナは異なるIPアドレスで同じ名前のままネットワークに参加します。名前が変わる、または IP が同じという選択肢は本文と逆です。また段落 2 では、古いコンテナへの接続は閉じられるとあるため、接続が開いたままという選択肢も誤りです。

Q2（inference）正解 C（検証モデル C）
  設問の和訳：段落 2 から、古いコンテナへの接続を持っていたコンテナについて何が推測できますか。
  設問：What can be inferred from paragraph 2 about containers that had connections to the old container?
  A. Docker Compose automatically reconnects them to the new container.
     Docker Compose が自動的に新しいコンテナへ再接続する。
  B. The network driver keeps the connections open until the old container stops.
     ネットワークドライバーは、古いコンテナが停止するまで接続を開いたままにする。
  C. Each container must detect the closure and reconnect by itself.
     各コンテナが接続の切断を検出し、自分で再接続しなければならない。
  D. The new container takes over the connections with the old IP address.
     新しいコンテナが古いIPアドレスのまま接続を引き継ぐ。
  根拠：段落 2「It is each container's responsibility to detect this condition, look up the name again, and reconnect.」
  解説：段落 2 では、古いコンテナへの接続は閉じられ、状況の検出、名前の再検索、再接続は各コンテナの責任だと述べています。Compose による自動再接続や、接続の引き継ぎは本文に書かれていません。古いアドレスは使えなくなるとも段落 1 にあります。

Q3（detail）正解 A（検証モデル A）
  設問の和訳：段落 3 は、デフォルトの bridge ネットワークについて何と述べていますか。
  設問：What does paragraph 3 say about the default bridge network?
  A. It is the safest networking option, and it applies when no mode is set.
     最も安全なネットワークの選択肢で、モードを指定しない場合に適用される。
  B. It requires each service to set `network_mode` explicitly to work.
     動作させるには、各サービスが `network_mode` を明示的に設定する必要がある。
  C. It disables service name DNS resolution but allows all port mapping.
     サービス名のDNS解決を無効にするが、すべてのポートマッピングを許可する。
  D. It gives every service direct access to the host's network interfaces.
     すべてのサービスにホストのネットワークインターフェースへの直接アクセスを与える。
  根拠：段落 3「By default, each service joins the project's bridge network.」
  解説：段落 3 によると、デフォルトでは各サービスはプロジェクトの bridge ネットワークに参加し、これは最も安全なモードです。`network_mode` を指定しない場合もこれが使われます。ホストのインターフェースに直接アクセスできるのは `host` モードであり、明示的な設定が必要という選択肢は「指定しなければこの種類になる」という記述と矛盾します。DNS 解決が効かないのも `host` モードの話です。

---- 本文の和訳 ----
### ネットワーク上のコンテナを更新する
(1) サービスの設定を変更し、`docker compose up` を実行して更新すると、古いコンテナは削除され、新しいコンテナが異なるIPアドレスで、同じ名前のままネットワークに参加します。実行中のコンテナはその名前を検索して新しいアドレスに接続できますが、古いアドレスは使えなくなります。
(2) 古いコンテナへの接続を開いているコンテナがあれば、その接続は閉じられます。この状態を検出し、名前を再度検索して再接続するのは、各コンテナの責任です。
### ネットワークモードを変更する
(3) デフォルトでは、各サービスはプロジェクトの bridge ネットワークに参加します。これは最も安全なネットワークモードです。`network_mode` を指定しない場合、作成されるのはこの種類のネットワークです。
(4) ネットワークモードはサービスごとに上書きできます。`network_mode` オプションは次の値を受け付けます。
(5) `host`: コンテナはホストのネットワークスタックを共有します。ポートマッピングは不要で、サポートもされず、サービス名のDNS解決も機能しません。ホストのインターフェースへの直接アクセスが必要な、ネットワークモニターのようなシステムレベルのツールに使用します。`network_mode: host` を使うコンテナは、ホストのすべてのポートにアクセスでき、ホスト上のすべてのネットワークトラフィックを観測できます。本当に必要な場合にのみ使用してください。
(6) `none`: コンテナのネットワークをすべて無効にします。
(7) `service:{name}`: サービス名を参照することで、指定したコンテナへのアクセスをコンテナに与えます。
(8) `container:{name}`: コンテナIDを参照することで、指定したコンテナへのアクセスをコンテナに与えます。
(9) 1つのプロジェクト内でモードを混在させることもできます。

---- 用語集 ----
  - joins（段落 1）：(ネットワークに)参加する、接続される
  - look up（段落 1）：(名前などを)調べて引く、名前解決する
  - responsibility（段落 2）：責任、担うべき役割
  - detect（段落 2）：検出する、気づく
  - reconnect（段落 2）：再接続する
  - By default（段落 3）：デフォルトでは、既定で
  - specify（段落 3）：指定する
  - override（段落 4）：上書きする、既定の設定を置き換える
  - on a per-service basis（段落 4）：サービスごとに
  - network stack（段落 5）：ネットワークスタック(OSのネットワーク機能一式)
  - resolution（段落 5）：(名前の)解決
  - observe（段落 5）：観測する、監視する
  - genuinely（段落 5）：本当に、真に
  - Turns off（段落 6）：無効にする、オフにする
  - referring to（段落 7）：~を参照する、~で指定する


========== 問題 2525：Choosing an E2E Testing Solution（Hard・361 語）==========

Q1（main_idea）正解 B（検証モデル B）
  設問の和訳：この文章の主な目的は何ですか。
  設問：What is the main purpose of this passage?
  A. To compare the cost of cross-browser testing with the cost of running headless browser tests.
     クロスブラウザテストのコストと、ヘッドレスブラウザでのテスト実行のコストを比較すること。
  B. To outline the key factors to weigh when selecting an E2E testing framework for an application.
     アプリケーション向けに E2E テストフレームワークを選ぶ際に考慮すべき主な要素を概説すること。
  C. To argue that E2E testing should be replaced by faster unit testing in CI/CD pipelines.
     CI/CD パイプラインでは E2E テストをより高速な単体テストに置き換えるべきだと主張すること。
  D. To explain how to configure parallelization and hot reloading in one specific E2E testing framework.
     特定の E2E テストフレームワーク1つで、並列化とホットリロードを設定する方法を説明すること。
  根拠：段落 1「When choosing an E2E testing framework, the following sections provide some guidance on things to keep in mind when choosing a testing framework for your application.」
  解説：導入部は、E2E テストフレームワークを選ぶときに心に留めるべき点を以降のセクションで示すと述べており、各セクション(クロスブラウザ、フィードバックの速さ、デバッグ、ヘッドレスでの可視性)も選定基準にあたります。E2E を単体テストに置き換えるべきという主張はありません。特定フレームワークの設定方法の説明もありません。クロスブラウザとヘッドレスのコスト比較もしていません。

Q2（detail）正解 A（検証モデル A）
  設問の和訳：段落 2 によると、チームがクロスブラウザテストの量に慎重になるべきなのはなぜですか。
  設問：According to paragraph 2, why should teams be careful about how much cross-browser testing they do?
  A. Each extra browser adds run time and hardware demands, so the gains become smaller.
     ブラウザが1つ増えるごとに実行時間とハードウェアの負荷が増えるため、得られる利点は小さくなっていく。
  B. Teams that reach 100% coverage must rewrite their tests whenever a browser is updated.
     100% のカバレッジに達したチームは、ブラウザが更新されるたびにテストを書き直さなければならない。
  C. Testing in several browsers tends to make tests flakier than testing in a single browser.
     複数のブラウザでテストすると、1つのブラウザでテストするよりテストが不安定になりやすい。
  D. Most modern E2E frameworks cannot run the same test in more than one browser reliably.
     最近の E2E フレームワークの多くは、同じテストを複数のブラウザで確実に実行できない。
  根拠：段落 2「cross browser testing has diminishing returns on a team's resources due to the additional time and machine power required to run them consistently」
  解説：段落 2 では、クロスブラウザテストは追加の時間とマシンパワーが必要なため、チームのリソースに対して収穫逓減になると述べています。つまり、ブラウザを増やすほどコストが増え、得られる効果は小さくなります。フレームワークが複数ブラウザで動かせないとは書かれていません。テストが不安定になるとも、ブラウザ更新のたびに書き直しが必要になるとも述べられていません。

Q3（vocabulary）正解 C（検証モデル C）
  設問の和訳：段落 4 の「leverage」に最も近い意味はどれですか。
  設問：The word "leverage" in paragraph 4 is closest in meaning to ...
  A. get rid of
  B. compete with
  C. make use of
  D. keep track of
  根拠：段落 4「modern end-to-end (E2E) test frameworks allow developers to leverage tools they are already familiar with」
  解説：「leverage tools they are already familiar with」は、すでに慣れているツールを活用するという意味で、「make use of」が最も近い表現です。「get rid of」(取り除く)・「compete with」(競う)・「keep track of」(把握し続ける)は、慣れたツールを使ってデバッグするという文脈に合いません。

Q4（purpose）正解 B（検証モデル B）
  設問の和訳：段落 5 で著者がスナップショットや動画に触れているのはなぜですか。
  設問：Why does the author mention snapshots and videos in paragraph 5?
  A. To recommend replacing terminal logs with recordings of manual testing sessions.
     ターミナルのログを、手動テストの様子を録画したものに置き換えることを勧めるため。
  B. To show how developers can learn why a test failed when no browser window is visible.
     ブラウザのウィンドウが表示されない状況でも、開発者がテストの失敗理由を知る方法を示すため。
  C. To explain why headless browsers run more slowly than browsers that show a window.
     ヘッドレスブラウザが、ウィンドウを表示するブラウザより遅く動く理由を説明するため。
  D. To describe a feature that older E2E frameworks already handled easily through integrations.
     従来の E2E フレームワークが、連携機能を通じてすでに簡単に扱えていた機能を説明するため。
  根拠：段落 5「the ability to see snapshots and/or videos of the application during testing, providing some insight into why errors are happening」
  解説：段落 5 では、ヘッドレスブラウザでは画面が見えないため、スナップショットや動画でテスト中のアプリを見られることがエラーの原因把握に役立つと述べています。速度の比較はしていません。ログを録画に置き換える提案もありません。最後の文で、これらの連携を維持するのは従来は面倒だったと述べているため、以前から簡単だったという選択肢も誤りです。

---- 本文の和訳 ----
### E2E テストソリューションの選び方
(1) Web における E2E(エンドツーエンド)テストは、不安定(flaky)なテストや開発プロセスを遅くするものだという悪評を得てきましたが、最近の E2E ツールは進歩し、より信頼性が高く、対話的で、役に立つテストを作れるようになっています。E2E テストフレームワークを選ぶ際に、以下のセクションでは、アプリケーション向けのテストフレームワークを選ぶときに心に留めておくべき点についての指針を示します。
### クロスブラウザテスト
(2) エンドツーエンド(E2E)テストが備える主な利点の1つとして知られているのは、アプリケーションを複数のブラウザにわたってテストできることです。100% のクロスブラウザカバレッジを持つことは望ましく思えるかもしれませんが、クロスブラウザテストは、安定して実行するために追加の時間とマシンパワーが必要になるため、チームのリソースに対して収穫逓減になることに注意が必要です。そのため、アプリケーションに必要なクロスブラウザテストの量を決めるときは、このトレードオフを意識することが重要です。
### より速いフィードバックループ
(3) エンドツーエンド(E2E)テストと開発における主な問題の1つは、スイート全体の実行に長い時間がかかることです。通常、これは継続的インテグレーション/デプロイ(CI/CD)パイプラインでしか実行されません。最近の E2E テストフレームワークは、並列化のような機能を追加することでこれを解決しやすくしており、CI/CD パイプラインが以前より桁違いに速く実行できることもよくあります。さらに、ローカルで開発しているときには、取り組んでいるページ向けのテストを1つだけ選んで実行でき、テストのホットリロードも提供されることで、開発者のワークフローと生産性を高められます。
### 第一級のデバッグ体験
(4) 開発者はこれまで、テストで何がうまくいかなかったのかを突き止めるために、ターミナルウィンドウでログを目で追うことに頼ってきましたが、最近のエンドツーエンド(E2E)テストフレームワークでは、ブラウザの開発者ツールなど、すでに慣れているツールを活用できます。
### ヘッドレスモードでの可視性
(5) エンドツーエンド(E2E)テストを継続的インテグレーション/デプロイのパイプラインで実行する場合、多くはヘッドレスブラウザで実行されます(つまり、ユーザーが見られるブラウザは開かれません)。最近の E2E テストフレームワークの重要な機能は、テスト中のアプリケーションのスナップショットや動画を見られることで、なぜエラーが起きているのかについての手がかりが得られます。以前は、こうした連携を維持するのは面倒でした。

---- 用語集 ----
  - flaky（段落 1）：(テストが)不安定な、成功したり失敗したりする
  - slowing down（段落 1）：〜を遅くする、減速させる
  - made strides（段落 1）：大きく進歩した
  - keep in mind（段落 1）：〜を心に留めておく、念頭に置く
  - known for（段落 2）：〜で知られている
  - coverage（段落 2）：(テストの)網羅範囲、カバレッジ
  - diminishing returns（段落 2）：収穫逓減(投入を増やしても得られる効果が小さくなっていくこと)
  - mindful（段落 2）：意識している、気をつけている
  - trade-off（段落 2）：トレードオフ(一方を得ると他方を失う関係)
  - parallelization（段落 3）：並列化(複数のテストを同時に実行すること)
  - allows for（段落 3）：〜を可能にする
  - magnitudes（段落 3）：桁(けた)、規模の大きさ
  - working on（段落 3）：〜に取り組んでいる
  - hot reloading（段落 3）：ホットリロード(変更を実行中に自動で反映すること)
  - relied on（段落 4）：〜に頼ってきた
  - leverage（段落 4）：〜を活用する
  - headless（段落 5）：ヘッドレスの(画面表示を持たない)
  - insight（段落 5）：洞察、手がかり
  - tedious（段落 5）：退屈で面倒な、手間のかかる


========== 問題 2508：Web Components vs. Vue Components（Hard・521 語）==========

Q1（main_idea）正解 C（検証モデル C）
  設問の和訳：この文章の主旨は何ですか。
  設問：What is the main point of this passage?
  A. Vue should be replaced by Custom Elements because browsers now cover every application need.
     ブラウザが今やあらゆるアプリケーションのニーズを満たしているので、Vue は Custom Elements に置き換えるべきだ。
  B. Framework-specific component models are risky because they break whenever the browser standards change.
     フレームワーク固有のコンポーネントモデルは、ブラウザの標準が変わるたびに壊れるため危険である。
  C. Custom Elements alone cannot meet real application needs, so Vue supplies missing capabilities.
     Custom Elements だけでは実際のアプリケーションのニーズを満たせないため、Vue が不足している機能を補っている。
  D. Custom Elements and Vue components are incompatible, so teams must choose one approach for the whole application.
     Custom Elements と Vue コンポーネントは互換性がないため、チームはアプリケーション全体でどちらか一方を選ばなければならない。
  根拠：段落 2「To build an actual application, we need quite a few additional capabilities which the platform does not cover:」
  解説：筆者は、Custom Elements だけを使えばアプリが「future-proof」になるという見方を単純すぎると述べ、プラットフォームがカバーしない機能(テンプレート、状態管理、SSR など)を Vue が提供していると説明しています。ブラウザがすべてのニーズを満たしているという主張は、段落 2 の内容と矛盾します。両者が互換性を持たないという記述はなく、むしろ機能が重なる部分があるとされています。フレームワーク固有のモデルが標準の変更で壊れるという主張も本文にはありません。

Q2（detail）正解 A（検証モデル A）
  設問の和訳：段落 5 によると、Vue の SSR はネイティブのカスタム要素の SSR とどう違いますか。
  設問：According to paragraph 5, how does Vue SSR differ from native custom elements SSR?
  A. Vue builds server output by joining strings where it can, instead of simulating a DOM.
     Vue は、可能な限り文字列を連結してサーバー出力を作り、DOM をシミュレートしない。
  B. Vue renders components only on the client, because server rendering would require a simulated DOM in Node.js.
     Vue はコンポーネントをクライアント側でのみレンダリングする。サーバーでのレンダリングには Node.js 上で模擬 DOM が必要になるからだ。
  C. Vue delegates server rendering to Web Vitals tooling, which measures metrics such as LCP before hydration.
     Vue はサーバーレンダリングを Web Vitals のツールに任せており、ハイドレーションの前に LCP などの指標を測定する。
  D. Vue serializes a mutated DOM after running components in Node.js, just like native custom elements do.
     Vue は、ネイティブのカスタム要素と同様に、Node.js 上でコンポーネントを実行した後、変更された DOM をシリアライズする。
  根拠：段落 5「Vue SSR compiles into string concatenation whenever possible, which is much more efficient」
  解説：段落 5 によると、ネイティブのカスタム要素の SSR は Node.js 上で DOM をシミュレートして変更後の DOM をシリアライズするのに対し、Vue SSR はできる限り文字列連結にコンパイルし、その方がはるかに効率的です。DOM をシリアライズする方式は Vue ではなくネイティブ側の説明です。Vue がクライアントのみで描画するという記述はありません。Web Vitals はあくまで SEO などに関わる指標であり、描画を担当するツールではありません。

Q3（vocabulary）正解 B（検証モデル B）
  設問の和訳：段落 8 の「entails」に最も近い意味はどれですか。
  設問：The word "entails" in paragraph 8 is closest in meaning to ...
  A. replaces
  B. involves
  C. prevents
  D. documents
  根拠：段落 8「Using these frameworks entails buying into their technical decisions on how to solve these problems」
  解説：「entails」は「〜を伴う、必然的に含む」の意味です。これらのフレームワークを使うことは、その技術的判断を受け入れることを必然的に含む、という文脈なので「involves」が最も近いです。「replaces」(置き換える)・「prevents」(妨げる)・「documents」(文書にする)では、フレームワークを使うとその技術的判断を受け入れることになる、という文脈に合いません。

Q4（detail）正解 B（検証モデル B）
  設問の和訳：段落 10 によると、eager なスロット評価によって生じる問題は何ですか。
  設問：According to paragraph 10, what is a problem caused by eager slot evaluation?
  A. Slot content cannot be passed to child components unless it is wrapped inside a shadow DOM.
     スロットの内容は、shadow DOM で包まないと子コンポーネントに渡せない。
  B. A component that receives slot content cannot decide the timing or the necessity of rendering it.
     スロットの内容を受け取るコンポーネントは、それをいつ、あるいはそもそもレンダリングするかどうかを決められない。
  C. Scoped slots become slower than native slots because they render their content once per update.
     スコープ付きスロットは、更新のたびに内容を一度レンダリングするため、ネイティブスロットより遅くなる。
  D. Native slots force the parent component to duplicate its styles inside every piece of slot content.
     ネイティブスロットでは、親コンポーネントがスロットの各内容の中でスタイルを重複して持たなければならない。
  根拠：段落 10「Eager slots also mean the receiving component cannot control when or whether to render a piece of slot content.」
  解説：段落 10 によれば、ネイティブスロットは eager(先行評価)なので、受け取る側のコンポーネントはスロット内容をいつ、または描画するかどうかを制御できません。shadow DOM で包む必要があるという記述や、スコープ付きスロットが遅いという記述、スタイルの重複がスロットの問題だという記述は、このリスト項目にはありません(スタイルの重複は段落 11 の別の話題です)。

Q5（purpose）正解 D（検証モデル D）
  設問の和訳：筆者はなぜ段落 7 で "in-house framework" に触れているのですか。
  設問：Why does the author mention an "in-house framework" in paragraph 7?
  A. To show that Custom Elements are unsupported in browsers unless a team writes its own framework.
     チームが独自のフレームワークを書かない限り、Custom Elements はブラウザで使えないことを示すため。
  B. To recommend building an in-house framework so that a team avoids depending on any community.
     チームがどんなコミュニティにも依存しないで済むように、自社フレームワークの構築を勧めるため。
  C. To argue that engineering teams are generally unable to build a component system on Custom Elements.
     エンジニアリングチームは一般に、Custom Elements の上にコンポーネントシステムを構築できないと主張するため。
  D. To warn that building the missing features yourself brings ongoing maintenance costs.
     不足している機能を自分で作ると、継続的な保守コストがかかることを警告するため。
  根拠：段落 7「this also means you are taking on the long-term maintenance burden of an in-house framework」
  解説：段落 7 では、優秀なチームなら Custom Elements の上に同等のものを作れるかもしれないが、それは自社フレームワークの長期的な保守負担を負うことになり、成熟したフレームワークのエコシステムの恩恵も失うと述べています。つまり「in-house framework」はその隠れたコストを示すために挙げられています。チームに能力がないとは言っておらず(「competent」なチームなら作れると認めています)、自社製を勧めてもいません。ブラウザが Custom Elements をサポートしていないという話でもありません。

---- 本文の和訳 ----
### Web Components と Vue コンポーネントの比較
(1) フレームワーク独自のコンポーネントモデルは避けるべきであり、Custom Elements だけを使えばアプリケーションが「将来にわたって安心」になると考える開発者もいます。ここでは、それがこの問題に対する過度に単純化された見方だと私たちが考える理由を説明します。
(2) 確かに Custom Elements と Vue コンポーネントには、ある程度機能の重なりがあります。どちらも、データの受け渡し、イベントの発行、ライフサイクル管理を備えた再利用可能なコンポーネントを定義できます。しかし、Web Components の API は比較的低レベルで最小限のものです。実際のアプリケーションを構築するには、プラットフォームがカバーしていない追加の機能がかなり多く必要になります。
(3) 宣言的で効率的なテンプレートシステム。
(4) コンポーネント間でのロジックの抽出と再利用を容易にする、リアクティブな状態管理システム。
(5) コンポーネントをサーバー上でレンダリングし、クライアント側でハイドレートする(SSR)ための高性能な方法。これは SEO や、LCP などの Web Vitals 指標にとって重要です。ネイティブのカスタム要素の SSR は通常、Node.js 上で DOM をシミュレートし、変更された DOM をシリアライズすることになります。一方、Vue の SSR は可能な限り文字列連結にコンパイルされるため、はるかに効率的です。
(6) Vue のコンポーネントモデルは、これらのニーズを念頭に置いた一貫したシステムとして設計されています。
(7) 有能なエンジニアリングチームがあれば、ネイティブの Custom Elements の上に同等のものを構築することはおそらく可能でしょう。しかしそれは、自社製フレームワークの長期的な保守の負担を引き受けることを意味し、同時に Vue のような成熟したフレームワークが持つエコシステムやコミュニティの恩恵を逃すことにもなります。
(8) Custom Elements をコンポーネントモデルの基盤にしたフレームワークもありますが、それらも上記の問題に対して独自の解決策を導入せざるを得ません。これらのフレームワークを使うことは、問題の解決方法に関する彼らの技術的判断を受け入れることを伴います。宣伝されていることとは裏腹に、それだけで将来起こりうる変更の混乱から自動的に守られるわけではありません。
(9) また、カスタム要素には制約が多いと感じる部分もいくつかあります。
(10) スロットの先行評価(eager evaluation)は、コンポーネントの合成を妨げます。Vue のスコープ付きスロットはコンポーネント合成のための強力な仕組みですが、ネイティブスロットが先行評価的であるため、カスタム要素では実現できません。また、スロットが先行評価されるということは、受け取る側のコンポーネントが、スロットの内容をいつ、あるいはそもそもレンダリングするかどうかを制御できないことも意味します。
(11) shadow DOM のスコープ付き CSS を使ったカスタム要素を現在配布するには、実行時に shadow root へ注入できるよう、CSS を JavaScript の中に埋め込む必要があります。また、SSR の場面ではマークアップ内でスタイルが重複する結果にもなります。この分野ではプラットフォーム機能が開発されていますが、現時点ではまだ広くサポートされておらず、本番環境でのパフォーマンスや SSR に関する懸念も解消されていません。それまでの間、Vue の SFC は、スタイルを通常の CSS ファイルとして抽出できる CSS スコープの仕組みを提供しています。
(12) Vue は常に Web プラットフォームの最新標準に追従し続けますし、プラットフォームが提供するものは、私たちの仕事を楽にしてくれるなら喜んで活用します。しかし、私たちの目標は、きちんと動き、今すぐ使える解決策を提供することです。そのためには、新しいプラットフォーム機能を批判的な視点で取り入れる必要があり、標準が不十分なあいだはその隙間を埋めることも含まれます。

---- 用語集 ----
  - future-proof（段落 1）：将来の変化があっても陳腐化しない
  - bare-bones（段落 2）：必要最低限の機能しかない
  - facilitates（段落 4）：〜を容易にする、促進する
  - hydrate（段落 5）：サーバー描画済みのHTMLをクライアント側で動作可能にする
  - serializing（段落 5）：データ構造を文字列などの形式に変換する
  - coherent（段落 6）：一貫性のある、筋の通った
  - taking on（段落 7）：(責任や負担)を引き受ける
  - in-house（段落 7）：社内の、自社で開発した
  - losing out on（段落 7）：〜の機会や利益を逃す
  - proprietary（段落 8）：独自の、特定の企業が所有する
  - entails（段落 8）：〜を伴う、必然的に含む
  - buying into（段落 8）：(考え方や方針)を受け入れる、信じて採用する
  - insulate（段落 8）：〜を影響から守る
  - churns（段落 8）：頻繁な変更や混乱(技術の移り変わりによる作り直しなど)
  - hinders（段落 10）：〜を妨げる
  - eager（段落 10）：先行して(すぐに)評価される、即時の
  - result in（段落 11）：〜という結果になる
  - worked on（段落 11）：〜に取り組まれている
  - as of now（段落 11）：現時点では
  - stay up to date with（段落 12）：〜の最新状態に追従する
  - leverage（段落 12）：〜を活用する
  - fall short（段落 12）：(期待や必要な水準に)達しない
